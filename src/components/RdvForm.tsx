// Prise de rendez-vous réelle sur la base de démonstration NeuraWeb (gestion : /admin/).
import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { createRdv, rdvError } from '../rdv';

const rdv = createRdv('osteo-paris');
type Service = { slug: string; name: string; price: number; duration_min: number };
type Slot = { time: string; free: boolean };

const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const FALLBACK: Service[] = [
  { slug: 'adulte', name: 'Consultation adulte', price: 80, duration_min: 60 },
  { slug: 'sportif', name: 'Consultation du sportif', price: 80, duration_min: 60 },
  { slug: 'enfant', name: 'Enfant et nourrisson', price: 70, duration_min: 45 },
  { slug: 'femme-enceinte', name: 'Femme enceinte', price: 70, duration_min: 45 },
  { slug: 'domicile', name: 'Consultation à domicile', price: 100, duration_min: 60 },
];
const label = 'block text-xs md:text-[10px] uppercase tracking-widest text-stone-500 mb-1.5';
const field = 'w-full border border-stone-200 bg-[var(--color-cream)] px-3 py-2.5 text-base md:text-sm text-stone-700 focus:outline-none focus:border-stone-400';

export default function RdvForm({ motifs }: { motifs: string[] }) {
  const [services, setServices] = useState<Service[]>(FALLBACK);
  const [item, setItem] = useState('adulte');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [f, setF] = useState({ prenom: '', nom: '', email: '', phone: '', motif: '', message: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ reference: string } | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  useEffect(() => { rdv.services('fr').then((s: Service[]) => s.length && setServices(s)).catch(() => {}); }, []);
  const loadSlots = () => {
    setTime(''); setSlots(null);
    if (date) rdv.slots(item, date).then(setSlots).catch(() => setSlots([]));
  };
  useEffect(loadSlots, [item, date]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!time) return setError('Choisissez une date puis un horaire.');
    setSending(true); setError('');
    try {
      setDone(await rdv.book({
        item, date, time, name: `${f.prenom} ${f.nom}`.trim(), email: f.email, phone: f.phone || undefined,
        notes: [f.motif, f.message].filter(Boolean).join(' · ') || undefined, locale: 'fr',
      }));
    } catch (ex) {
      setError(rdvError(ex, 'fr'));
      if ((ex as { code?: string }).code === 'slot_slot_taken') loadSlots();
    } finally { setSending(false); }
  };

  if (done) {
    return (
      <div className="text-center py-12" role="status">
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: 'var(--color-sage-light)' }}>
          <Send size={22} style={{ color: 'var(--color-sage-ink)' }} />
        </div>
        <h3 className="text-2xl text-stone-800 mb-3" style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}>Rendez-vous réservé</h3>
        <p className="text-stone-600 text-sm" style={{ fontFamily: 'var(--font-body)' }}>
          Le {new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à {time}.<br />Référence <strong>{done.reference}</strong>
        </p>
        <button type="button" className="mt-6 text-xs uppercase tracking-widest underline text-stone-500" onClick={() => { setDone(null); setDate(''); }}>Nouveau rendez-vous</button>
      </div>
    );
  }

  return (
    <form className="space-y-3.5" onSubmit={submit} style={{ fontFamily: 'var(--font-body)' }}>
      <label className="block"><span className={label}>Consultation</span>
        <select className={field} value={item} onChange={(e) => setItem(e.target.value)}>
          {services.map((s) => <option key={s.slug} value={s.slug}>{s.name} — {s.price} € · {s.duration_min} min</option>)}
        </select></label>
      <label className="block"><span className={label}>Date</span>
        <input type="date" required min={today()} className={field} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {date && (
        <div><span className={label}>Horaire</span>
          {slots === null ? <p className="text-sm text-stone-400">Chargement…</p>
            : !slots.some((s) => s.free) ? <p className="text-sm text-stone-500">Aucun horaire disponible ce jour.</p>
            : <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto">
                {slots.filter((s) => s.free).map((s) => (
                  <button key={s.time} type="button" aria-pressed={time === s.time} onClick={() => { setTime(s.time); setError(''); }}
                    className={`py-2 text-sm border ${time === s.time ? 'bg-[var(--color-ink)] text-[var(--color-cream)] border-[var(--color-ink)]' : 'border-stone-200 bg-[var(--color-cream)] text-stone-700'}`}>{s.time}</button>
                ))}
              </div>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className={label}>Prénom</span><input required className={field} autoComplete="given-name" value={f.prenom} onChange={set('prenom')} /></label>
        <label className="block"><span className={label}>Nom</span><input required className={field} autoComplete="family-name" value={f.nom} onChange={set('nom')} /></label>
      </div>
      <label className="block"><span className={label}>Email</span><input type="email" required className={field} autoComplete="email" value={f.email} onChange={set('email')} /></label>
      <label className="block"><span className={label}>Téléphone</span><input type="tel" className={field} autoComplete="tel" value={f.phone} onChange={set('phone')} /></label>
      <label className="block"><span className={label}>Motif</span>
        <select className={field} value={f.motif} onChange={set('motif')}><option value="">Choisissez un motif</option>{motifs.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label className="block"><span className={label}>Message (facultatif)</span><textarea rows={2} maxLength={300} className={`${field} resize-none`} value={f.message} onChange={set('message')} /></label>
      <button type="submit" disabled={sending} className="w-full bg-[var(--color-ink)] text-[var(--color-cream)] text-xs md:text-[11px] px-8 py-4 uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-60">
        <Send size={13} /> {sending ? 'Réservation…' : 'Réserver ce créneau'}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <p className="text-center text-[11px] text-stone-500">N’indiquez ici aucune information médicale : nous en parlerons pendant la séance. Vos informations servent uniquement à traiter cette demande et sont effacées automatiquement sous 1 heure.</p>
    </form>
  );
}

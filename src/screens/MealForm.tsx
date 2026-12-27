import { Ban, Camera, Check, ExternalLink, History as HistoryIcon, Meh, Repeat2, RotateCcw, Star, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { restaurantPath } from '../lib/paths'
import { Stars, VerdictChip } from '../components/ui'
import { cx } from '../lib/cx'
import { norm, relativeDate, todayIso } from '../lib/format'
import { downscaleImage } from '../lib/image'
import { linkLabel, orderLinkFrom, platformFromUrl } from '../lib/share'
import { dishesAt, previousOrder } from '../lib/meals'
import { MAX_RATING, VERDICTS, type Meal, type MealInput, type Verdict } from '../lib/types'
import { useMeals } from '../state/contexts'
import { useReaction } from '../state/contexts'

const BASE_PLATFORMS = ['Wolt', 'Uber Eats', 'Just Eat', 'Direct']
const VERDICT_ICON = { another: Repeat2, maybe: Meh, never: Ban }

export function MealForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { meals, loading } = useMeals()

  if (loading) return <p className="p-8 text-center text-muted">Loading…</p>

  const existing = id ? meals.find((m) => m.id === id) : undefined
  if (id && !existing)
    return (
      <div className="flex flex-col items-center gap-4 p-8 text-center">
        <p className="font-display text-xl font-bold">That meal isn't here any more.</p>
        <Link to="/" className="font-semibold text-accent-ink">
          Back home
        </Link>
      </div>
    )

  const from = params.get('from') ? meals.find((m) => m.id === params.get('from')) : undefined
  return (
    <FormBody
      key={id ?? 'new'}
      existing={existing}
      from={from}
      preset={{
        restaurant: params.get('restaurant') ?? '',
        platform: params.get('platform'),
        orderUrl: params.get('orderUrl'),
      }}
    />
  )
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label
      className={cx(
        'flex flex-col justify-center gap-0.5 rounded-2xl border border-line bg-surface px-3.5 py-2.5 focus-within:border-accent',
        className,
      )}
    >
      <span className="text-[11px] font-semibold text-muted">{label}</span>
      {children}
    </label>
  )
}

function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'h-10 shrink-0 rounded-full px-3.5 text-sm font-semibold',
        active ? 'bg-ink text-bg' : 'border border-line bg-surface',
      )}
    >
      {children}
    </button>
  )
}

const inputClass = 'w-full bg-transparent p-0 font-semibold outline-none placeholder:font-normal placeholder:text-muted/70'

interface Preset {
  restaurant: string
  platform: string | null
  orderUrl: string | null
}

function FormBody({ existing, from, preset }: { existing?: Meal; from?: Meal; preset: Preset }) {
  const navigate = useNavigate()
  const location = useLocation()
  const react = useReaction()
  const { meals, restaurants, platforms, create, update, remove, mode } = useMeals()
  const seed = existing ?? from

  const [name, setName] = useState(seed?.name ?? '')
  const [restaurant, setRestaurant] = useState(seed?.restaurant ?? preset.restaurant)
  const [platform, setPlatform] = useState<string | null>(seed?.platform ?? preset.platform)
  const [orderUrl, setOrderUrl] = useState(seed?.orderUrl ?? preset.orderUrl ?? '')
  const [otherPlatform, setOtherPlatform] = useState(false)
  const [orderedOn, setOrderedOn] = useState(existing?.orderedOn ?? todayIso())
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [verdict, setVerdict] = useState<Verdict | null>(existing?.verdict ?? null)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [price, setPrice] = useState(existing?.price != null ? String(existing.price) : '')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(existing?.photoUrl ?? null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => () => void (preview?.startsWith('blob:') && URL.revokeObjectURL(preview)), [preview])

  const known = restaurants.find((r) => norm(r) === norm(restaurant))
  const restaurantSuggestions = restaurants
    .filter((r) => norm(r) !== norm(restaurant) && norm(r).includes(norm(restaurant)))
    .slice(0, 4)
  const dishSuggestions = known
    ? dishesAt(meals, known)
        .filter((d) => norm(d.name) !== norm(name) && norm(d.name).includes(norm(name)))
        .slice(0, 4)
    : []
  const previous = previousOrder(meals, restaurant, name, existing?.id)
  const platformOptions = [...BASE_PLATFORMS, ...platforms.filter((p) => !BASE_PLATFORMS.some((b) => norm(b) === norm(p)))]
  const customPlatform = platform !== null && !platformOptions.some((p) => norm(p) === norm(platform))

  const missing = [!name.trim() && 'what you ate', !restaurant.trim() && 'the restaurant', !rating && 'a rating', !verdict && 'a verdict'].filter(
    Boolean,
  ) as string[]

  const pickRating = (n: number) => {
    if (n === MAX_RATING && rating !== MAX_RATING) react('good')
    setRating(n)
  }

  const pickVerdict = (v: Verdict) => {
    if (v !== verdict) react(v)
    setVerdict(v)
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    try {
      const blob = await downscaleImage(file, mode === 'demo' ? 640 : 1280)
      setPhoto(blob)
      setRemovePhoto(false)
      setPreview(URL.createObjectURL(blob))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that photo.')
    }
  }

  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/'))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (missing.length || !verdict) return
    const parsedPrice = price.trim() ? Number(price.replace(',', '.')) : null
    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      setError('The price should be a number, like 129 or 89.50.')
      return
    }
    const parsedLink = orderUrl.trim() ? orderLinkFrom(orderUrl) : null
    if (orderUrl.trim() && !parsedLink) {
      setError('The order link should be a web address, like https://wolt.com/…')
      return
    }
    const input: MealInput = {
      name,
      restaurant: known ?? restaurant,
      platform,
      orderedOn,
      rating,
      verdict,
      notes,
      price: parsedPrice,
      orderUrl: parsedLink,
      photo,
      removePhoto,
    }
    setSaving(true)
    setError(null)
    try {
      if (existing) {
        await update(existing.id, input)
        goBack()
      } else {
        await create(input)
        react('saved', `${name.trim()} · ${(known ?? restaurant).trim()}`)
        navigate('/')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Saving failed. Try again.')
      setSaving(false)
    }
  }

  const onDelete = async () => {
    if (!existing || !window.confirm(`Delete "${existing.name}"? This can't be undone.`)) return
    try {
      await remove(existing.id)
      navigate('/history', { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Deleting failed. Try again.')
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto flex min-h-dvh max-w-md flex-col pb-[calc(96px+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between px-3 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
        <button type="button" onClick={goBack} aria-label="Close" className="flex size-11 items-center justify-center rounded-full">
          <X size={22} strokeWidth={2.2} aria-hidden />
        </button>
        <h1 className="font-display text-xl font-bold">{existing ? 'Edit bite' : 'New bite'}</h1>
        <span className="size-11" />
      </header>

      <div className="flex flex-col gap-3.5 px-5">
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            aria-label={preview ? 'Change photo' : 'Add photo (optional)'}
            className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-[1.5px] border-dashed border-line bg-surface text-muted"
          >
            {preview ? <img src={preview} alt="" className="absolute inset-0 size-full object-cover" /> : <Camera size={24} aria-hidden />}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void pickPhoto(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <Field label="What did you eat?" className="h-16 flex-1">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Classic Cheeseburger"
              autoFocus={!seed}
              autoComplete="off"
              maxLength={120}
              className={cx(inputClass, 'text-[17px]')}
            />
          </Field>
        </div>
        {preview && (
          <button
            type="button"
            onClick={() => {
              setPhoto(null)
              setPreview(null)
              setRemovePhoto(true)
            }}
            className="-mt-1.5 self-start text-[13px] font-semibold text-accent-ink"
          >
            Remove photo
          </button>
        )}
        {dishSuggestions.length > 0 && (
          <div className="no-scrollbar -mx-5 -mt-1 flex gap-2 overflow-x-auto px-5">
            {dishSuggestions.map((d) => (
              <Chip key={d.name} onClick={() => setName(d.name)}>
                {d.name}
              </Chip>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Field label="Restaurant" className="h-16">
            <input
              value={restaurant}
              onChange={(e) => setRestaurant(e.target.value)}
              placeholder="Burger House"
              autoComplete="off"
              maxLength={120}
              className={cx(inputClass, 'text-[17px]')}
            />
          </Field>
          {restaurantSuggestions.length > 0 && (
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
              {restaurantSuggestions.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRestaurant(r)}
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-sm font-semibold text-accent-ink"
                >
                  <HistoryIcon size={15} aria-hidden />
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>

        {previous && (
          <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              Last time, {relativeDate(previous.orderedOn)}: <Stars rating={previous.rating} />
              <VerdictChip verdict={previous.verdict} />
            </span>
            {previous.notes && <span className="leading-relaxed">“{previous.notes}”</span>}
          </div>
        )}

        <div className="flex flex-col gap-0.5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold" id="rating-label">
              How was it?
            </span>
            <span className="text-sm text-muted">
              {rating ? (
                <>
                  <span className="font-display text-xl font-extrabold text-ink">{rating}</span>/{MAX_RATING}
                </>
              ) : (
                `1 to ${MAX_RATING}`
              )}
            </span>
          </div>
          <div className="-mx-1 grid grid-cols-10" role="group" aria-labelledby="rating-label">
            {Array.from({ length: MAX_RATING }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => pickRating(n)}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                aria-pressed={rating === n}
                className="flex h-11 items-center justify-center"
              >
                <Star
                  size={27}
                  strokeWidth={1.8}
                  aria-hidden
                  className={n <= rating ? 'fill-star text-star' : 'text-line'}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold" id="verdict-label">
            Order it again?
          </span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="verdict-label">
            {VERDICTS.map(({ value, label }) => {
              const Icon = VERDICT_ICON[value]
              const active = verdict === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => pickVerdict(value)}
                  aria-pressed={active}
                  className={cx(
                    'flex h-20 flex-col items-center justify-center gap-1.5 rounded-[18px] text-[15px] font-semibold transition-colors',
                    !active && 'border border-line bg-surface',
                    !active && value === 'another' && 'text-accent-ink',
                    active && value === 'another' && 'bg-accent text-white shadow-[0_6px_16px_rgba(194,80,46,0.3)]',
                    active && value === 'maybe' && 'border-[1.5px] border-star-ink bg-sand',
                    active && value === 'never' && 'bg-never text-never-ink',
                  )}
                >
                  <Icon size={22} strokeWidth={2.3} aria-hidden />
                  <span className={value === 'another' ? 'font-display text-xl font-extrabold tracking-wide condensed' : ''}>
                    {label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <Field label="Note for next time">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="No onions, extra sauce…"
            className="w-full resize-none bg-transparent p-0 text-[15px] leading-relaxed outline-none placeholder:text-muted/70"
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Optional</span>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="group" aria-label="Ordered via">
            {platformOptions.map((p) => (
              <Chip
                key={p}
                active={platform !== null && norm(platform) === norm(p)}
                onClick={() => {
                  setOtherPlatform(false)
                  setPlatform(platform !== null && norm(platform) === norm(p) ? null : p)
                }}
              >
                {p}
              </Chip>
            ))}
            <Chip
              active={otherPlatform || customPlatform}
              onClick={() => {
                setOtherPlatform(true)
                if (!customPlatform) setPlatform('')
              }}
            >
              Other…
            </Chip>
          </div>
          {(otherPlatform || customPlatform) && (
            <Field label="Ordered via" className="h-14">
              <input
                value={platform ?? ''}
                onChange={(e) => setPlatform(e.target.value || null)}
                placeholder="Foodora, phone call…"
                maxLength={40}
                autoFocus
                className={cx(inputClass, 'text-[15px]')}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Date" className="h-14">
              <input
                type="date"
                value={orderedOn}
                max={todayIso()}
                onChange={(e) => setOrderedOn(e.target.value || todayIso())}
                className={cx(inputClass, 'text-[15px]')}
              />
            </Field>
            <Field label="Price" className="h-14">
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 129"
                className={cx(inputClass, 'text-[15px]')}
              />
            </Field>
          </div>
          <Field label="Order link (for “Order again”)" className="h-14">
            <input
              value={orderUrl}
              onChange={(e) => {
                setOrderUrl(e.target.value)
                const link = orderLinkFrom(e.target.value)
                const app = link && platformFromUrl(link)
                if (app && platform === null) setPlatform(app)
              }}
              inputMode="url"
              autoComplete="off"
              maxLength={500}
              placeholder="Paste the restaurant's Wolt or Uber Eats link"
              className={cx(inputClass, 'text-[15px]')}
            />
          </Field>
        </div>

        {existing && (
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            {existing.orderUrl && (
              <a
                href={existing.orderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent-soft text-[15px] font-semibold text-accent-ink"
              >
                <ExternalLink size={18} aria-hidden /> Order again on {linkLabel(existing.orderUrl)}
              </a>
            )}
            <Link
              to={`/add?from=${existing.id}`}
              className="flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[15px] font-semibold"
            >
              <RotateCcw size={18} aria-hidden /> Log this again
            </Link>
            <Link
              to={restaurantPath(existing.restaurant)}
              className="flex h-12 items-center justify-center rounded-full text-[15px] font-semibold text-accent-ink"
            >
              Everything from {existing.restaurant}
            </Link>
            <button
              type="button"
              onClick={() => void onDelete()}
              className="flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-accent-ink"
            >
              <Trash2 size={18} aria-hidden /> Delete
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent-ink">
            {error}
          </p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto flex max-w-md flex-col gap-1.5">
          {missing.length > 0 && <p className="text-center text-xs text-muted">Still needed: {missing.join(', ')}</p>}
          <button
            type="submit"
            disabled={saving || missing.length > 0}
            className="flex h-14 items-center justify-center gap-2 rounded-full bg-accent text-[17px] font-bold text-white shadow-[0_8px_18px_rgba(194,80,46,0.28)] disabled:opacity-50 disabled:shadow-none"
          >
            <Check size={20} strokeWidth={2.6} aria-hidden />
            {saving ? 'Saving…' : existing ? 'Save changes' : 'Save bite'}
          </button>
        </div>
      </div>
    </form>
  )
}

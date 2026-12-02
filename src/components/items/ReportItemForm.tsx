import { Loader2, Lock, ShieldAlert } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { todayInputValue } from '../../lib/format'
import {
  createReport,
  getCategories,
} from '../../services/itemService'
import type { Category, ReportType } from '../../types/database'
import { ErrorBanner, FieldError, inputClass, labelClass } from '../auth/AuthCard'
import { Button } from '../ui/Button'
import { ImageUploader } from './ImageUploader'

interface ReportItemFormProps {
  reportType: ReportType
}

interface FieldErrors {
  title?: string
  category?: string
  description?: string
  itemDate?: string
  location?: string
}

/**
 * Shared lost/found report form (Modules 3 + 4). The public fields go to
 * `item_reports`; identifying details go to the SEPARATE private table
 * via itemService.createReport and are never displayed publicly.
 */
export function ReportItemForm({ reportType }: ReportItemFormProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isLost = reportType === 'lost'

  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesError, setCategoriesError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [itemDate, setItemDate] = useState('')
  const [location, setLocation] = useState('')
  const [identifyingDetails, setIdentifyingDetails] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)

  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    getCategories()
      .then((rows) => {
        if (active) setCategories(rows)
      })
      .catch(() => {
        if (active) {
          setCategoriesError(
            'Could not load the category list. Please refresh the page and try again.',
          )
        }
      })
    return () => {
      active = false
    }
  }, [])

  const validate = (): boolean => {
    const next: FieldErrors = {}
    if (!title.trim()) next.title = 'Please give the item a title.'
    else if (title.trim().length < 3)
      next.title = 'Title should be at least 3 characters.'
    if (!categoryId) next.category = 'Please choose a category.'
    if (!description.trim())
      next.description = 'Please describe the item.'
    else if (description.trim().length < 10)
      next.description = 'Please add a little more detail (at least 10 characters).'
    if (!itemDate)
      next.itemDate = isLost ? 'Please pick the date you lost it.' : 'Please pick the date you found it.'
    else if (itemDate > todayInputValue())
      next.itemDate = 'The date cannot be in the future.'
    if (!location.trim())
      next.location = isLost
        ? 'Please say where you lost it.'
        : 'Please say where you found it.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!user) {
      setFormError('You need to be logged in to submit a report.')
      return
    }
    if (!validate()) return
    setSubmitting(true)
    try {
      const report = await createReport(user.id, {
        report_type: reportType,
        title,
        description,
        category_id: categoryId,
        item_date: itemDate,
        location,
        identifying_details: identifyingDetails,
        imageFile,
      })
      navigate(`/items/${report.id}`, {
        state: {
          message: isLost
            ? 'Your lost item report has been published. Anyone who finds it can now see it here.'
            : 'Your found item report has been published. Thank you for helping its owner.',
        },
      })
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not publish your report. Please try again.',
      )
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorBanner message={formError ?? categoriesError} />

      <div className="space-y-5">
        <div>
          <label htmlFor="report-title" className={labelClass}>
            Item title *
          </label>
          <input
            id="report-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isLost ? 'e.g. Black leather wallet' : 'e.g. Set of keys with a blue keyring'}
            className={inputClass(!!errors.title)}
          />
          <FieldError message={errors.title} />
        </div>

        <div>
          <label htmlFor="report-category" className={labelClass}>
            Category *
          </label>
          <select
            id="report-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={inputClass(!!errors.category)}
          >
            <option value="">Choose a category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <FieldError message={errors.category} />
        </div>

        <div>
          <label htmlFor="report-description" className={labelClass}>
            Public description *
          </label>
          <textarea
            id="report-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder={
              isLost
                ? 'Colour, brand, size, and anything a finder could recognise — but keep unique proof details in the private box below.'
                : 'General description only: colour, type, condition. Keep unique ownership clues OUT of this box.'
            }
            className={inputClass(!!errors.description)}
          />
          <FieldError message={errors.description} />
          {!isLost && (
            <p className="mt-2 flex items-start gap-2 rounded-xl bg-amber/10 px-3 py-2.5 text-xs leading-5 text-amber-600">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              Do not include sensitive ownership clues in this public
              description — anyone could copy them to make a fake claim.
              Put them in the private identifying details box below instead.
            </p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="report-date" className={labelClass}>
              {isLost ? 'Date lost *' : 'Date found *'}
            </label>
            <input
              id="report-date"
              type="date"
              max={todayInputValue()}
              value={itemDate}
              onChange={(e) => setItemDate(e.target.value)}
              className={inputClass(!!errors.itemDate)}
            />
            <FieldError message={errors.itemDate} />
          </div>
          <div>
            <label htmlFor="report-location" className={labelClass}>
              {isLost ? 'Where did you lose it? *' : 'Where did you find it? *'}
            </label>
            <input
              id="report-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. IUB Library, Main Campus"
              className={inputClass(!!errors.location)}
            />
            <FieldError message={errors.location} />
          </div>
        </div>

        <div>
          <span className={labelClass}>Photo (optional)</span>
          <ImageUploader file={imageFile} onChange={setImageFile} />
        </div>

        <div>
          <label htmlFor="report-private" className={labelClass}>
            Identifying details (private)
          </label>
          <textarea
            id="report-private"
            value={identifyingDetails}
            onChange={(e) => setIdentifyingDetails(e.target.value)}
            rows={3}
            placeholder={
              isLost
                ? 'e.g. A scratch on the back cover, a name written inside, the last 4 digits of a card inside…'
                : 'e.g. A unique mark, an engraving, or contents only the real owner would know about…'
            }
            className={inputClass(false)}
          />
          <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-slate-text/70">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-dark dark:text-teal" />
            Private — only you and the admin can see this. It is stored in a
            separate private table and is never shown on public pages. It
            helps the admin verify real ownership claims.
          </p>
        </div>
      </div>

      <Button
        type="submit"
        variant={isLost ? 'primary' : 'accent'}
        disabled={submitting}
        className="mt-7 w-full py-3 text-base sm:w-auto sm:px-8"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Publishing…
          </>
        ) : isLost ? (
          'Publish Lost Item Report'
        ) : (
          'Publish Found Item Report'
        )}
      </Button>
    </form>
  )
}

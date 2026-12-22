import { useEffect, useMemo, useRef } from 'react'
import { t } from '../i18n'
import './postcard.css'

type Props = { postcard: Blob; cityName: string; onClose: () => void }

/** Shows a finished postcard, to be saved or sent. */
export function PostcardDialog({ postcard, cityName, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])

  const url = useMemo(() => URL.createObjectURL(postcard), [postcard])
  const file = useMemo(
    () => new File([postcard], `postcard-${cityName.toLowerCase()}.png`, { type: 'image/png' }),
    [postcard, cityName],
  )
  // not all browsers can pass on files
  const canShare = navigator.canShare?.({ files: [file] }) ?? false

  const share = async () => {
    try {
      await navigator.share({ files: [file], title: t(`Greetings from ${cityName}`, `Grüsse aus ${cityName}`) })
    } catch (error) {
      // closing the menu is not a problem
      if (!(error instanceof DOMException && error.name === 'AbortError')) console.warn('Could not share:', error)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="postcard-dialog"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
    >
      <img src={url} alt={t(`Painted postcard of ${cityName}`, `Gemalte Postkarte aus ${cityName}`)} />
      <div>
        <a href={url} download={file.name}>
          {t('Save', 'Speichern')}
        </a>
        {canShare && (
          <button type="button" onClick={() => void share()}>
            {t('Share', 'Teilen')}
          </button>
        )}
        <button type="button" onClick={() => dialog.current?.close()}>
          {t('Close', 'Schliessen')}
        </button>
      </div>
    </dialog>
  )
}

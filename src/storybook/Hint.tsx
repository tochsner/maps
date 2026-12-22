import './loading.css'

/** A note at the bottom of the map, which fades out once it is not needed anymore. */
export function Hint({ text, isVisible }: { text: string; isVisible: boolean }) {
  return (
    <p className={`hint ${isVisible ? '' : 'hint-done'}`} role="status">
      {text}
    </p>
  )
}

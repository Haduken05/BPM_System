import cat from '../../assets/loading_cat.gif'

type Props = {
  text?: string // the line under the picture (the three dots are added)
  compact?: boolean // smaller, for inside a card
  fullscreen?: boolean // covers the whole screen (loading the system)
}

// the loading cat, with the text and three moving dots under it
// (index.html shows the same thing while the system files download)
export default function Loading({ text = 'Loading', compact = false, fullscreen = false }: Props) {
  return (
    <div className={'loading' + (compact ? ' compact' : '') + (fullscreen ? ' fullscreen' : '')} role="status" aria-live="polite">
      <div className="loading-cat">
        <img src={cat} alt="" />
      </div>
      <p className="loading-text">
        {text}
        <span className="loading-dots" aria-hidden="true">
          <i>.</i>
          <i>.</i>
          <i>.</i>
        </span>
      </p>
    </div>
  )
}

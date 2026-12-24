import {type Track} from './Types.tsx'

export default function TrackElement(track: Track) {
  return (
    <li className="track">
      <a href={`track?id=${track.id}`}>
        <img src={track.albumImageUrl}></img>
        <a className='title'>{track.title}</a>
      </a>
    </li>
  )
}

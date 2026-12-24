import {type Artist} from './Types.tsx'

export default function ArtistElement(artist: Artist) {
  return (
    <li className="artist">
      <a href={`artist?id=${artist.id}`}>
        <img src={artist.imageUrl}></img>
        <a className='name'>{artist.name}</a>
      </a>
    </li>
  )
}

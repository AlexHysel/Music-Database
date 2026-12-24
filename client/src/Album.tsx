import {type Album} from './Types.tsx'

export default function ArtistElement(album: Album) {
  return (
    <li className="album">
      <a href={`artist?id=${album.id}`}>
        <img src={album.imageUrl}></img>
        <a className='title'>{album.title}</a>
      </a>
    </li>
  )
}

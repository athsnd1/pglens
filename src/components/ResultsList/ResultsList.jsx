import styles from "./ResultsList.module.scss";

export default function ResultsList({results, onSelectItem}) {


  return (
    <div className={styles.list_container}>
        {/* <span className={styles.result_title}>results (pick one):</span> */}

        {results.map((show, index) => {
            const imageUrl = show.poster_path 
            ? `https://image.tmdb.org/t/p/w500${show.poster_path}` 
            : `https://placehold.co/500x750?text=No+Image+Available`;

            return <div key={index} className={styles.show} onClick={() => {onSelectItem(show)}}>

              <div className={styles.movie_poster}>
                <img src={imageUrl} alt={show.title || show.name} />
              </div>

               {index + 1}. <strong>{show.original_title || show.original_name}</strong> ({show.media_type}) &mdash; {show.overview}
            </div>
        })}
    </div>
  )
}

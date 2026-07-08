import styles from "./InfoCard.module.scss";

export default function InfoCard({showName, showRating, summary, loading}){


    return(
        <div className={styles.info_container}>

            <div className={styles.info_top}>
                <span className={styles.show_name}>{showName}</span>

                {/* Add logic to change rating colors to variables in variables partial file*/}
                <span className={styles.rating} data-rating={showRating}>{showRating}</span>
            </div>

            <div className={styles.summary}>
                <span className={styles.ai}>✨ AI Summary: </span>
                <span className={styles.summary_text}>{loading ? "Loading AI insights..." : summary}</span>
            </div>

        </div>
    )
}
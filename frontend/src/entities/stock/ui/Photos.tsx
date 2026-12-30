import styles from "./Photos.module.css";
import { Stock } from "../model/types";
export function Photos({ photos }: { photos: Stock["photos"] }) {
  return (
    <div className={styles.photos}>
      {photos.map((p) => (
        <a
          target="_blank"
          rel="noreferrer"
          key={p.id}
          href={"/api/stocks/photos/" + p.id}
        >
          <img alt="Открыть фотографию" src={"/api/stocks/photos/" + p.id} />
        </a>
      ))}
    </div>
  );
}

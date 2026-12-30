import { Photos, Stock } from "@/entities/stock";
export function UploadPhoto({
  files,
  attach,
  existing,
}: {
  files: File[];
  attach: (files: File[]) => void;
  existing?: Stock["photos"];
}) {
  return (
    <section className="panel" id="photos">
      <h2>Фотографии</h2>
      {existing && <Photos photos={existing} />}
      <div className="actions">
        <label className="button">
          Добавить фото
          <input
            hidden
            type="file"
            multiple
            accept="image/png,image/jpeg"
            onChange={(e) => {
              attach([...files, ...Array.from(e.target.files || [])]);
              e.target.value = "";
            }}
          />
        </label>
        <p>JPEG или PNG, до 10 МБ на файл</p>
      </div>
      {files.map((f, i) => (
        <button
          type="button"
          className="link"
          key={i}
          onClick={() => attach(files.filter((_, idx) => idx !== i))}
        >
          {f.name} ×
        </button>
      ))}
    </section>
  );
}

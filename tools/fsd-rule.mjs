import path from "node:path";

const layers = ["app", "pages", "widgets", "features", "entities", "shared"];
// A slice can use its own relative modules and the public API of lower layers.
export function checkImport(file, specifier, typeOnly = false) {
  const relative = specifier.startsWith(".");
  if (!relative && !specifier.startsWith("@/")) return;
  const target = relative
    ? path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier))
    : specifier.slice(2);
  const [layer, slice] = file.split("/");
  const [to, name, ...inside] = target.split("/");
  if (!layers.includes(to) || !name) return "Импорт вне слоёв FSD";
  if (layer === to && (layer === "app" || slice === name)) {
    if (!relative) return "Внутри слайса используйте относительный путь";
    return;
  }
  if (relative) return "Между слайсами нужен публичный API через @/";
  if (
    layer === "entities" &&
    to === layer &&
    typeOnly &&
    inside.join("/") === "@x/" + slice
  )
    return;
  if (
    layers.indexOf(to) <= layers.indexOf(layer) &&
    !(layer === "shared" && to === layer)
  )
    return "Нельзя импортировать соседний слайс или вышележащий слой";
  if (inside.length)
    return "Внутренний файл слайса закрыт, используйте его index.ts";
}
export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    const file = path
      .relative("frontend/src", context.filename)
      .split(path.sep)
      .join("/");
    function inspect(node) {
      const source =
        node.type === "TSImportType"
          ? (node.argument?.literal ?? node.source)
          : node.source;
      if (typeof source?.value !== "string") return;
      const message = checkImport(
        file,
        source.value,
        node.type === "TSImportType" ||
          node.importKind === "type" ||
          node.exportKind === "type",
      );
      if (message) context.report({ node, message });
    }
    return {
      ImportDeclaration: inspect,
      ExportNamedDeclaration: inspect,
      ExportAllDeclaration: inspect,
      ImportExpression: inspect,
      TSImportType: inspect,
    };
  },
};

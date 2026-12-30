export const activeMetrics = {
  metrics: { where: { retired: false }, orderBy: { id: "asc" as const } },
};

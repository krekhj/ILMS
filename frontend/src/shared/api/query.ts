import { useMutation, useQuery } from "@tanstack/react-query";
import { api, client } from "./client";
export function useList<T>(path: string, enabled = true) {
  return useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled });
}
export function useSave<T, R>(
  fn: (data: T) => Promise<R>,
  done: (result: R) => void,
) {
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      await client.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== "auth/me",
      });
      done(result);
    },
  });
}

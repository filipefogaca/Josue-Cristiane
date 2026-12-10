import { queryOptions } from "@tanstack/react-query";
import { getAdminRegistry, getPublicRegistry } from "./gifts.functions";
export const publicRegistryQuery = queryOptions({
  queryKey: ["registry", "public"],
  queryFn: () => getPublicRegistry(),
  staleTime: 15000,
});
export const adminRegistryQuery = queryOptions({
  queryKey: ["registry", "admin"],
  queryFn: () => getAdminRegistry(),
  staleTime: 0,
});

import { onRequestGet as __view__bookId___id__ts_onRequestGet } from "D:\\projects\\web-comic\\book-management-client\\functions\\view\\[bookId]\\[id].ts"
import { onRequest as ___well_known_ard_json_ts_onRequest } from "D:\\projects\\web-comic\\book-management-client\\functions\\.well-known\\ard.json.ts"
import { onRequestGet as __detail__id__ts_onRequestGet } from "D:\\projects\\web-comic\\book-management-client\\functions\\detail\\[id].ts"
import { onRequestGet as __search_ts_onRequestGet } from "D:\\projects\\web-comic\\book-management-client\\functions\\search.ts"
import { onRequestGet as __sitemap_xml_ts_onRequestGet } from "D:\\projects\\web-comic\\book-management-client\\functions\\sitemap.xml.ts"
import { onRequestGet as __index_ts_onRequestGet } from "D:\\projects\\web-comic\\book-management-client\\functions\\index.ts"

export const routes = [
    {
      routePath: "/view/:bookId/:id",
      mountPath: "/view/:bookId",
      method: "GET",
      middlewares: [],
      modules: [__view__bookId___id__ts_onRequestGet],
    },
  {
      routePath: "/.well-known/ard.json",
      mountPath: "/.well-known",
      method: "",
      middlewares: [],
      modules: [___well_known_ard_json_ts_onRequest],
    },
  {
      routePath: "/detail/:id",
      mountPath: "/detail",
      method: "GET",
      middlewares: [],
      modules: [__detail__id__ts_onRequestGet],
    },
  {
      routePath: "/search",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__search_ts_onRequestGet],
    },
  {
      routePath: "/sitemap.xml",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__sitemap_xml_ts_onRequestGet],
    },
  {
      routePath: "/",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__index_ts_onRequestGet],
    },
  ]
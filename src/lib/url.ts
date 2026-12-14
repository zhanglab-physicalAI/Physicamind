// Adds the deploy base path, for example "/Physicamind/", to a path on this site.
export function url(path = ''): string {
  return import.meta.env.BASE_URL.replace(/\/?$/, '/') + path;
}

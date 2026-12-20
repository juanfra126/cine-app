export default async function handler(req, res) {
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(503).json({ error: "Falta configurar TMDB_API_KEY en Vercel." });
  const { action = "trending", type = "all", query = "", page = "1", id = "" } = req.query || {};
  const base = "https://api.themoviedb.org/3";
  const lang = "es-ES";
  let path;
  const p = Math.max(1, Math.min(500, Number(page) || 1));
  if (action === "search") {
    if (!query.trim()) return res.status(200).json({ results: [] });
    path = `/search/multi?query=${encodeURIComponent(query)}&include_adult=false&page=${p}&language=${lang}`;
  } else if (action === "details") {
    if (!/^\d+$/.test(String(id)) || !["movie", "tv"].includes(type)) return res.status(400).json({ error: "Título inválido." });
    path = `/${type}/${id}?append_to_response=images&include_image_language=es,en,null&language=${lang}`;
  } else if (action === "providers") {\n    if (!/^\\d+$/.test(String(id)) || !["movie", "tv"].includes(type)) return res.status(400).json({ error: "Título inválido." });\n    path = `/${type}/${id}/watch/providers`;\n  } else if (action === "popular") {
    const media = ["movie", "tv"].includes(type) ? type : "movie";
    path = `/${media}/popular?page=${p}&language=${lang}`;
  } else if (action === "discover") {
    const media = ["movie", "tv"].includes(type) ? type : "movie";
    const genre = req.query.genre ? `&with_genres=${encodeURIComponent(req.query.genre)}` : "";
    path = `/discover/${media}?page=${p}&sort_by=popularity.desc&include_adult=false&language=${lang}${genre}`;
  } else {
    path = `/trending/all/week?language=${lang}&page=${p}`;
  }
  try {
    const isV4 = key.length > 40;
    const url = isV4 ? base + path : base + path + (path.includes("?") ? "&" : "?") + "api_key=" + encodeURIComponent(key);
    const response = await fetch(url, { headers: { ...(isV4 ? { Authorization: `Bearer ${key}` } : {}), accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Error consultando TMDB." });
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=86400");
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: "No se pudo conectar con el catálogo." });
  }
}

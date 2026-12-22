// Ported verbatim from the old site (../site/index.html).

export const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

export const DDD_UF: Record<number, string> = {11:"SP",12:"SP",13:"SP",14:"SP",15:"SP",16:"SP",17:"SP",18:"SP",19:"SP",21:"RJ",22:"RJ",24:"RJ",27:"ES",28:"ES",31:"MG",32:"MG",33:"MG",34:"MG",35:"MG",37:"MG",38:"MG",41:"PR",42:"PR",43:"PR",44:"PR",45:"PR",46:"PR",47:"SC",48:"SC",49:"SC",51:"RS",53:"RS",54:"RS",55:"RS",61:"DF",62:"GO",64:"GO",63:"TO",65:"MT",66:"MT",67:"MS",68:"AC",69:"RO",71:"BA",73:"BA",74:"BA",75:"BA",77:"BA",79:"SE",81:"PE",87:"PE",82:"AL",83:"PB",84:"RN",85:"CE",88:"CE",86:"PI",89:"PI",91:"PA",93:"PA",94:"PA",92:"AM",97:"AM",95:"RR",96:"AP",98:"MA",99:"MA"};

export interface Phone { label: string; digits: string; full: string }

/** Identity of a lead: its @handle when it has one, otherwise its name (sites/links are not unique). */
export function leadKey(l: { instagram: string; nome: string }): string {
  const ig = (l.instagram || "").trim();
  return (ig.startsWith("@") ? ig : l.nome || "").toLowerCase().trim();
}

export function phones(l: { whatsapp: string }): Phone[] {
  return (l.whatsapp || "")
    .split(/\s*[/,;]\s*|\s+ou\s+/i)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      let d = p.replace(/\D/g, "");
      if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
      return { label: p, digits: d, full: "55" + d };
    })
    .filter((p) => p.digits.length >= 10);
}

export function uf(l: { local: string; whatsapp: string }): string {
  const m = (l.local || "").toUpperCase().match(/\b([A-Z]{2})\b(?!.*\b[A-Z]{2}\b)/);
  if (m && UFS.includes(m[1])) return m[1];
  const p = phones(l)[0];
  if (p) return DDD_UF[+p.digits.slice(0, 2)] || "";
  return "";
}

export function tipoCls(l: { tipo: string }): "canil" | "gatil" | "ambos" {
  const t = (l.tipo || "").toLowerCase();
  return t.includes("canil") && t.includes("gatil") ? "ambos" : t.includes("gatil") ? "gatil" : "canil";
}

export const isPet = (l: { tipo: string }) => /canil|gatil/i.test(l.tipo || "");

export function tipoTxt(l: { tipo: string }): string {
  if (!isPet(l)) return (l.tipo || "").trim().toLowerCase();
  return { ambos: "criatório", gatil: "gatil", canil: "canil" }[tipoCls(l)];
}

export function seguidoresNum(l: { seguidores: string }): number {
  const s = (l.seguidores || "").toLowerCase().replace(/\./g, "").replace(",", ".");
  const n = parseFloat(s) || 0;
  return s.includes("mil") ? n * 1000 : s.includes("mi") ? n * 1e6 : n;
}

export function hash(s: string): number {
  let x = 2166136261;
  for (const c of String(s)) {
    x ^= c.codePointAt(0)!;
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}

/** City name from the "local" column: "Recife/PE", "Curitiba/PR - DDD 41", "Erechim". Empty if only a DDD/UF. */
export function cidade(l: { local: string }): string {
  const s = (l.local || "")
    .replace(/\s*[-–]\s*DDD\b.*$/i, "")
    .replace(/\s*(?:\/|\s[-–,]\s?)\s*[A-Za-z]{2}\s*$/, "")
    .trim();
  if (!s || /^DDD\b/i.test(s) || /^[A-Za-z]{2}$/.test(s)) return "";
  return s;
}

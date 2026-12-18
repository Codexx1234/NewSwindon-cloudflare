export function getContextualContactHref(pathname: string) {
  if (pathname === "/empresas" || pathname === "/empresas/") {
    return "/empresas#contacto-empresas";
  }
  return "/#contacto";
}

export function getContextualWhatsAppMessage(pathname: string) {
  if (pathname === "/empresas" || pathname === "/empresas/") {
    return "¡Hola! Me interesa obtener información sobre la capacitación de inglés para empresas.";
  }
  if (pathname.includes("ninos")) {
    return "¡Hola! Me interesa obtener información sobre los cursos de inglés para niños.";
  }
  if (pathname.includes("adultos")) {
    return "¡Hola! Me interesa obtener información sobre los cursos de inglés para adultos.";
  }
  return "¡Hola! Me interesa obtener información sobre los cursos de inglés en NewSwindon.";
}

export function normalizeWhatsAppPhone(phone: string) {
  const rawPhone = phone
    .replace(/\s/g, "")
    .replace(/^\+/, "")
    .replace(/-/g, "");
  if (rawPhone.startsWith("54")) return rawPhone;
  if (rawPhone.startsWith("15")) return `54911${rawPhone.slice(2)}`;
  return `549${rawPhone}`;
}

export function buildWhatsAppUrl(phone: string, pathname: string) {
  const encodedMessage = encodeURIComponent(
    getContextualWhatsAppMessage(pathname)
  );
  return `https://wa.me/${normalizeWhatsAppPhone(phone)}?text=${encodedMessage}`;
}

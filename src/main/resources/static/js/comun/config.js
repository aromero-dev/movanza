// =====================================================
// config.js — Valores fijos de todo el sitio Movanza
// Se carga PRIMERO en todas las páginas (tienda y panel).
// =====================================================

// --- Backend ---
// Ruta base de la API. Como el front se sirve desde el mismo
// Spring Boot (puerto 8083), alcanza con la ruta relativa al dominio.
const API_BASE = "/api";

// --- Datos de la marca (COMPLETAR con los reales) ---
// WhatsApp: solo números, con código de país, sin + ni espacios.
// Ejemplo Argentina: 549 + característica + número → "5491123456789"
const WHATSAPP_MARCA = "5490000000000";

// Usuario de Instagram, sin @
const INSTAGRAM_MARCA = "movanza_";

// --- Tienda ---
// Descuento informativo por pagar en efectivo (0.05 = 5%)
const DESCUENTO_EFECTIVO = 0.05;

// Clave con la que se guarda el carrito en el localStorage del navegador
const CLAVE_CARRITO = "movanza_carrito";

// --- Panel: fotos de productos ---
// Máximo de fotos por producto
const MAX_FOTOS = 10;

// Tamaño máximo por foto en MB (igual que spring.servlet.multipart.max-file-size=5MB)
const MAX_MB_FOTO = 5;

// Tipos de imagen aceptados (los mismos del accept="" del input-foto)
const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
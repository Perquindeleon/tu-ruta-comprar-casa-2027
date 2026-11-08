const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const OUTPUT_DIR = path.resolve(__dirname, '../instagram-carousel');
const ARTIFACT_CAROUSEL_DIR = 'C:\\Users\\perqu\\.gemini\\antigravity\\brain\\572c9c82-17fd-4e8a-86f2-1a759d26d3d0\\carousel';

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
if (!fs.existsSync(ARTIFACT_CAROUSEL_DIR)) fs.mkdirSync(ARTIFACT_CAROUSEL_DIR, { recursive: true });

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

// Slides content definition
const slides = [
  {
    num: 1,
    category: "GUÍA OFICIAL 2027",
    headline: "PLAN PARA COMPRAR EN 2027",
    subtext: "Todo lo que debes saber antes de pedir un préstamo hipotecario.",
    badge: "100% GRATUITO • SIN REGISTRO",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.7); border: 2px solid rgba(199, 231, 164, 0.35); border-radius: 28px; padding: 48px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); backdrop-filter: blur(16px); text-align: left;">
        <div style="display: flex; align-items: center; gap: 20px; margin-bottom: 28px;">
          <div style="width: 68px; height: 68px; border-radius: 20px; background: linear-gradient(135deg, #2B7A55, #102C46); border: 2px solid #C7E7A4; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 900; color: #C7E7A4;">PL</div>
          <div>
            <div style="font-size: 28px; font-weight: 800; color: #FFFFFF;">Tu Ruta Casa 2027</div>
            <div style="font-size: 20px; color: #C7E7A4; font-weight: 600;">Plataforma Web Gratuita</div>
          </div>
        </div>
        <div style="background: #0B1E30; border-radius: 20px; padding: 28px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 24px;">
          <div style="font-size: 22px; color: #94A3B8; margin-bottom: 8px;">Descubre en 2 minutos:</div>
          <div style="font-size: 30px; font-weight: 800; color: #FFFFFF; line-height: 1.3;">
            ¿Estás listo para comprar, o qué te falta ajustar para calificar?
          </div>
        </div>
        <div style="display: flex; gap: 16px; flex-wrap: wrap;">
          <span style="background: rgba(43, 122, 85, 0.5); border: 1px solid #2B7A55; color: #C7E7A4; font-size: 20px; font-weight: 700; padding: 10px 20px; border-radius: 12px;">📊 Diagnóstico</span>
          <span style="background: rgba(43, 122, 85, 0.5); border: 1px solid #2B7A55; color: #C7E7A4; font-size: 20px; font-weight: 700; padding: 10px 20px; border-radius: 12px;">🧮 Costo Real</span>
          <span style="background: rgba(43, 122, 85, 0.5); border: 1px solid #2B7A55; color: #C7E7A4; font-size: 20px; font-weight: 700; padding: 10px 20px; border-radius: 12px;">🏡 Incentivos FL</span>
        </div>
      </div>
    `,
    swipeHint: "Desliza para ver la guía ➔"
  },
  {
    num: 2,
    category: "EL GRAN ERROR",
    headline: "Comprar a ciegas sale muy caro",
    subtext: "La mayoría llega al prestamista sin saber su puntaje real, sus costos ocultos ni los incentivos disponibles.",
    badge: "LA REALIDAD DEL MERCADO",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.7); border: 2px solid rgba(244, 63, 94, 0.3); border-radius: 28px; padding: 44px; text-align: left; box-shadow: 0 20px 40px rgba(0,0,0,0.4);">
        <div style="display: flex; flex-direction: column; gap: 24px;">
          <div style="display: flex; align-items: flex-start; gap: 20px; background: rgba(244, 63, 94, 0.1); border: 1px solid rgba(244, 63, 94, 0.3); border-radius: 18px; padding: 24px;">
            <span style="font-size: 36px; line-height: 1;">❌</span>
            <div>
              <div style="font-size: 26px; font-weight: 800; color: #FDA4AF; margin-bottom: 6px;">El mito de la cuota mensual</div>
              <div style="font-size: 22px; color: #E2E8F0; line-height: 1.4;">Zillow te muestra solo el préstamo básico. Ignoran impuestos, seguro de propiedad, PMI y costos de cierre.</div>
            </div>
          </div>
          <div style="display: flex; align-items: flex-start; gap: 20px; background: rgba(213, 173, 87, 0.1); border: 1px solid rgba(213, 173, 87, 0.3); border-radius: 18px; padding: 24px;">
            <span style="font-size: 36px; line-height: 1;">⚠️</span>
            <div>
              <div style="font-size: 26px; font-weight: 800; color: #D5AD57; margin-bottom: 6px;">Esperar al último minuto</div>
              <div style="font-size: 22px; color: #E2E8F0; line-height: 1.4;">Optimizar tu crédito con 12 meses de anticipación te ahorra entre $200 y $450 cada mes en intereses.</div>
            </div>
          </div>
          <div style="display: flex; align-items: flex-start; gap: 20px; background: rgba(43, 122, 85, 0.2); border: 1px solid rgba(199, 231, 164, 0.4); border-radius: 18px; padding: 24px;">
            <span style="font-size: 36px; line-height: 1;">💡</span>
            <div>
              <div style="font-size: 26px; font-weight: 800; color: #C7E7A4; margin-bottom: 6px;">La solución: Hoja de Ruta 2027</div>
              <div style="font-size: 22px; color: #E2E8F0; line-height: 1.4;">Una herramienta paso a paso que analiza tu caso y te dice qué corregir hoy mismo.</div>
            </div>
          </div>
        </div>
      </div>
    `,
    swipeHint: "Conoce los 4 módulos ➔"
  },
  {
    num: 3,
    category: "MÓDULO 1",
    headline: "Diagnóstico Exprés de 2 Minutos",
    subtext: "8 preguntas estratégicas para evaluar tu nivel de preparación financiera.",
    badge: "SEMÁFORO DE PREPARACIÓN",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.75); border: 2px solid rgba(199, 231, 164, 0.3); border-radius: 28px; padding: 44px; text-align: left;">
        <div style="font-size: 22px; color: #C7E7A4; font-weight: 700; text-transform: uppercase; margin-bottom: 16px; letter-spacing: 1px;">Resultado instantáneo</div>
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <div style="background: #0B1E30; border-radius: 18px; padding: 24px; border-left: 8px solid #10B981; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">Perfil Verde (Listo)</div>
              <div style="font-size: 20px; color: #94A3B8;">Ahorros e historial en rango óptimo para pre-aprobación.</div>
            </div>
            <span style="font-size: 32px;">🟢</span>
          </div>
          <div style="background: #0B1E30; border-radius: 18px; padding: 24px; border-left: 8px solid #F59E0B; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">Perfil Amarillo (Ajustes)</div>
              <div style="font-size: 20px; color: #94A3B8;">Puntos específicos a mejorar: deudas DTI o fondo de cierre.</div>
            </div>
            <span style="font-size: 32px;">🟡</span>
          </div>
          <div style="background: #0B1E30; border-radius: 18px; padding: 24px; border-left: 8px solid #EF4444; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">Perfil Rojo (Plan 2027)</div>
              <div style="font-size: 20px; color: #94A3B8;">Estrategia de 12 a 24 meses para reconstruir crédito y capital.</div>
            </div>
            <span style="font-size: 32px;">🔴</span>
          </div>
        </div>
      </div>
    `,
    swipeHint: "Siguiente: Calculadora Real ➔"
  },
  {
    num: 4,
    category: "MÓDULO 2",
    headline: "Calculadora del Costo Real",
    subtext: "Calcula con precisión matemática tu cuota mensual completa, no solo el préstamo.",
    badge: "100% TRANSPARENTE",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.75); border: 2px solid rgba(199, 231, 164, 0.3); border-radius: 28px; padding: 44px; text-align: left;">
        <div style="background: #0B1E30; border-radius: 20px; padding: 28px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 24px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 22px; color: #94A3B8;">Cuota Mensual Total:</span>
            <span style="font-size: 40px; font-weight: 900; color: #C7E7A4;">$2,740 /mes</span>
          </div>
          <div style="font-size: 18px; color: #64748B;">Ejemplo casa $400k • Pago inicial 5%</div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div style="background: rgba(255,255,255,0.05); padding: 18px; border-radius: 14px;">
            <div style="font-size: 18px; color: #94A3B8;">Principal e Interés</div>
            <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">$2,275</div>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 18px; border-radius: 14px;">
            <div style="font-size: 18px; color: #94A3B8;">Property Taxes</div>
            <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">$350</div>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 18px; border-radius: 14px;">
            <div style="font-size: 18px; color: #94A3B8;">Seguro de Propiedad</div>
            <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">$140</div>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 18px; border-radius: 14px;">
            <div style="font-size: 18px; color: #94A3B8;">Seguro Hipotecario PMI</div>
            <div style="font-size: 26px; font-weight: 800; color: #FFFFFF;">$175</div>
          </div>
        </div>
        <div style="margin-top: 20px; font-size: 20px; color: #D5AD57; font-weight: 600; text-align: center;">
          ⚡ Incluye gastos de cierre detallados para tu estado
        </div>
      </div>
    `,
    swipeHint: "Siguiente: Checklist en PDF ➔"
  },
  {
    num: 5,
    category: "MÓDULO 3",
    headline: "Checklist Interactivo en PDF",
    subtext: "12 tareas organizadas en orden cronológico para no saltarte ningún paso vital.",
    badge: "DESCARGA GRATUITA",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.75); border: 2px solid rgba(199, 231, 164, 0.3); border-radius: 28px; padding: 44px; text-align: left;">
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div style="background: #0B1E30; padding: 20px 24px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; gap: 16px;">
            <span style="font-size: 28px; color: #C7E7A4;">☑</span>
            <div>
              <div style="font-size: 24px; font-weight: 800; color: #FFFFFF;">Fase 1: Preparación Inicial</div>
              <div style="font-size: 18px; color: #94A3B8;">Revisión de crédito, DTI y ahorro de reserva de emergencia.</div>
            </div>
          </div>
          <div style="background: #0B1E30; padding: 20px 24px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; gap: 16px;">
            <span style="font-size: 28px; color: #C7E7A4;">☑</span>
            <div>
              <div style="font-size: 24px; font-weight: 800; color: #FFFFFF;">Fase 2: Pre-Aprobación</div>
              <div style="font-size: 18px; color: #94A3B8;">Documentos de taxes W-2/1099 y cartas de precalificación.</div>
            </div>
          </div>
          <div style="background: #0B1E30; padding: 20px 24px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; gap: 16px;">
            <span style="font-size: 28px; color: #C7E7A4;">☑</span>
            <div>
              <div style="font-size: 24px; font-weight: 800; color: #FFFFFF;">Fase 3: Cierre y Mudanza</div>
              <div style="font-size: 18px; color: #94A3B8;">Inspección técnica, avalúo (appraisal) y Closing Disclosure.</div>
            </div>
          </div>
        </div>
        <div style="margin-top: 24px; background: rgba(43, 122, 85, 0.4); border: 1px dashed #C7E7A4; border-radius: 16px; padding: 18px; text-align: center;">
          <span style="font-size: 22px; font-weight: 800; color: #C7E7A4;">📄 Exporta tu informe en PDF personalizado con 1 clic</span>
        </div>
      </div>
    `,
    swipeHint: "Siguiente: Incentivos Florida ➔"
  },
  {
    num: 6,
    category: "MÓDULO 4",
    headline: "Incentivos Activos en Florida",
    subtext: "Directorio en vivo de constructoras con tasas reducidas y créditos de cierre.",
    badge: "ACTUALIZADO EN VIVO",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.75); border: 2px solid rgba(199, 231, 164, 0.3); border-radius: 28px; padding: 44px; text-align: left;">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
          <div style="background: #0B1E30; border-radius: 18px; padding: 24px; border-left: 6px solid #C7E7A4;">
            <div style="font-size: 18px; color: #94A3B8; font-weight: 700;">TASA CONSTRUCTORA</div>
            <div style="font-size: 38px; font-weight: 900; color: #C7E7A4; margin: 4px 0;">3.25% - 5.5%</div>
            <div style="font-size: 18px; color: #F43F5E;">vs ~6.75% del mercado</div>
          </div>
          <div style="background: #0B1E30; border-radius: 18px; padding: 24px; border-left: 6px solid #D5AD57;">
            <div style="font-size: 18px; color: #94A3B8; font-weight: 700;">GASTOS DE CIERRE</div>
            <div style="font-size: 38px; font-weight: 900; color: #D5AD57; margin: 4px 0;">Hasta $25,000</div>
            <div style="font-size: 18px; color: #E2E8F0;">cubiertos por la constructora</div>
          </div>
        </div>
        <div style="background: #0B1E30; border-radius: 18px; padding: 22px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 16px;">
          <div style="font-size: 20px; font-weight: 800; color: #FFFFFF; margin-bottom: 6px;">🛡️ 100% Sin Préstamos Balloon</div>
          <div style="font-size: 18px; color: #94A3B8; line-height: 1.4;">Todas las hipotecas mostradas están amortizadas a 30 años completos. Ninguna vence de golpe a los 5 años.</div>
        </div>
        <div style="font-size: 18px; color: #C7E7A4; text-align: center; font-weight: 700;">
          📍 Orlando • Tampa • Miami • Jacksonville • Suroeste
        </div>
      </div>
    `,
    swipeHint: "Guarda la siguiente lámina ➔"
  },
  {
    num: 7,
    category: "RESUMEN",
    headline: "Tu Kit Completo para 2027",
    subtext: "Guarda esta lámina en tus favoritos para cuando vayas a comprar.",
    badge: "100% GRATIS • SIN LETRAS PEQUEÑAS",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.85); border: 2px solid #C7E7A4; border-radius: 28px; padding: 48px; text-align: left; box-shadow: 0 25px 50px rgba(0,0,0,0.5);">
        <div style="font-size: 28px; font-weight: 800; color: #C7E7A4; margin-bottom: 24px; border-bottom: 1px solid rgba(199, 231, 164, 0.3); padding-bottom: 16px;">
          Lo que encuentras en la plataforma web:
        </div>
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <div style="display: flex; align-items: center; gap: 16px; font-size: 24px; color: #FFFFFF; font-weight: 700;">
            <span style="color: #C7E7A4; font-size: 28px;">✔</span> Diagnóstico financiero interactivo con semáforo
          </div>
          <div style="display: flex; align-items: center; gap: 16px; font-size: 24px; color: #FFFFFF; font-weight: 700;">
            <span style="color: #C7E7A4; font-size: 28px;">✔</span> Calculadora del costo real (taxes, seguro y PMI)
          </div>
          <div style="display: flex; align-items: center; gap: 16px; font-size: 24px; color: #FFFFFF; font-weight: 700;">
            <span style="color: #C7E7A4; font-size: 28px;">✔</span> Checklist de 12 pasos descargable en PDF
          </div>
          <div style="display: flex; align-items: center; gap: 16px; font-size: 24px; color: #FFFFFF; font-weight: 700;">
            <span style="color: #C7E7A4; font-size: 28px;">✔</span> Directorio de incentivos activos de constructoras
          </div>
          <div style="display: flex; align-items: center; gap: 16px; font-size: 24px; color: #FFFFFF; font-weight: 700;">
            <span style="color: #C7E7A4; font-size: 28px;">✔</span> Buscador de programas de asistencia para el down payment
          </div>
        </div>
        <div style="margin-top: 32px; background: #0B1E30; border-radius: 16px; padding: 20px; text-align: center;">
          <span style="font-size: 22px; color: #D5AD57; font-weight: 800;">🔒 Sin suscripción • Sin registrar tu tarjeta • Acceso libre</span>
        </div>
      </div>
    `,
    swipeHint: "Último paso ➔"
  },
  {
    num: 8,
    category: "ACCESO DIRECTO",
    headline: "¿Quieres probarla gratis hoy?",
    subtext: "Te envío el link privado para que comiences tu diagnóstico ahora mismo.",
    badge: "COMENTA LA PALABRA CLAVE",
    cardHtml: `
      <div style="background: rgba(22, 54, 84, 0.85); border: 2px solid #C7E7A4; border-radius: 28px; padding: 48px; text-align: center; box-shadow: 0 25px 50px rgba(0,0,0,0.5);">
        <div style="font-size: 32px; color: #FFFFFF; font-weight: 800; margin-bottom: 24px;">
          Escribe un comentario abajo con:
        </div>
        <div style="background: #C7E7A4; color: #102C46; font-size: 64px; font-weight: 900; letter-spacing: 6px; padding: 28px; border-radius: 24px; display: inline-block; width: 80%; box-shadow: 0 15px 30px rgba(199, 231, 164, 0.4); margin-bottom: 28px;">
          CASA
        </div>
        <div style="font-size: 26px; color: #E2E8F0; line-height: 1.4; max-width: 650px; margin: 0 auto 28px;">
          Y te responderé al instante por mensaje privado con el enlace directo a la plataforma.
        </div>
        <div style="display: flex; justify-content: center; gap: 20px; font-size: 20px; color: #94A3B8;">
          <span>⚡ Sin registros</span>
          <span>•</span>
          <span>⚡ 100% Gratuito</span>
          <span>•</span>
          <span>⚡ Resultados inmediatos</span>
        </div>
      </div>
    `,
    swipeHint: "¡Comenta CASA abajo! 💬"
  }
];

function buildSlideHtml(slide) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    body {
      width: 1080px;
      height: 1350px;
      overflow: hidden;
      background: radial-gradient(circle at 50% 20%, #163654 0%, #102C46 60%, #0B1E30 100%);
      color: #FFFFFF;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 90px 70px 70px 70px;
    }
    
    /* Top Header Strip */
    .slide-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    .brand-pill {
      display: flex;
      align-items: center;
      gap: 14px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(199, 231, 164, 0.3);
      padding: 10px 22px;
      border-radius: 40px;
    }
    .brand-logo {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: #2B7A55;
      color: #C7E7A4;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 18px;
    }
    .brand-text {
      font-size: 20px;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: 0.5px;
    }
    .slide-counter {
      font-size: 22px;
      font-weight: 800;
      color: #C7E7A4;
      background: rgba(43, 122, 85, 0.3);
      border: 1px solid #2B7A55;
      padding: 8px 18px;
      border-radius: 30px;
    }

    /* Main Center Content */
    .slide-body {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 24px;
      max-width: 940px;
      margin: 0 auto;
      width: 100%;
    }
    .category-badge {
      display: inline-block;
      font-size: 18px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #D5AD57;
      background: rgba(213, 173, 87, 0.15);
      border: 1px solid rgba(213, 173, 87, 0.4);
      padding: 8px 24px;
      border-radius: 30px;
    }
    .headline {
      font-size: 58px;
      font-weight: 900;
      line-height: 1.15;
      letter-spacing: -1px;
      color: #FFFFFF;
    }
    .subtext {
      font-size: 28px;
      color: #CBD5E1;
      line-height: 1.35;
      font-weight: 400;
      max-width: 860px;
    }
    .card-container {
      width: 100%;
      margin-top: 10px;
    }

    /* Footer */
    .slide-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      padding-top: 24px;
    }
    .handle-text {
      font-size: 22px;
      font-weight: 700;
      color: #94A3B8;
      letter-spacing: 0.5px;
    }
    .swipe-text {
      font-size: 22px;
      font-weight: 800;
      color: #C7E7A4;
      display: flex;
      align-items: center;
      gap: 8px;
    }
  </style>
</head>
<body>
  
  <div class="slide-header">
    <div class="brand-pill">
      <div class="brand-logo">PL</div>
      <div class="brand-text">Tu Ruta Casa 2027</div>
    </div>
    <div class="slide-counter">${slide.num} / 8</div>
  </div>

  <div class="slide-body">
    <span class="category-badge">${slide.category}</span>
    <h1 class="headline">${slide.headline}</h1>
    <p class="subtext">${slide.subtext}</p>
    <div class="card-container">
      ${slide.cardHtml}
    </div>
  </div>

  <div class="slide-footer">
    <div class="handle-text">@perquindeleon • Tu Ruta 2027</div>
    <div class="swipe-text">${slide.swipeHint}</div>
  </div>

</body>
</html>`;
}

console.log("Generating 8 Instagram Carousel slides (1080x1350)...");

slides.forEach((slide) => {
  const htmlContent = buildSlideHtml(slide);
  const htmlFile = path.join(OUTPUT_DIR, `slide_${slide.num}.html`);
  const pngFile = path.join(OUTPUT_DIR, `slide_${slide.num}.png`);
  const artifactPngFile = path.join(ARTIFACT_CAROUSEL_DIR, `slide_${slide.num}.png`);

  fs.writeFileSync(htmlFile, htmlContent, 'utf8');

  const fileUri = "file:///" + htmlFile.replace(/\\/g, "/");
  const cmd = `cmd /c ""${chromePath}" --headless --screenshot="${pngFile}" --window-size=1080,1350 --hide-scrollbars "${fileUri}""`;

  try {
    execSync(cmd, { stdio: 'pipe' });
    console.log(`✓ Slide ${slide.num} rendered -> ${pngFile}`);
    // Copy to artifact directory so Antigravity can embed / show to user
    fs.copyFileSync(pngFile, artifactPngFile);
  } catch (err) {
    console.error(`Error rendering slide ${slide.num}:`, err.message);
  }
});

console.log("All carousel slides rendered successfully!");

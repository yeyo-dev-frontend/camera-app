import type { FaceEffectMode } from "../types/faceDetection";
import type {
  EntityAnchorSide,
  ParanormalEntityId,
} from "../types/paranormalEntity";

interface OfflineLoreEntry {
  readonly anomalies: readonly string[];
  readonly verdicts: readonly string[];
  readonly whispers: readonly string[];
}

const OFFLINE_FILTER_LORE: Record<string, OfflineLoreEntry> = {
  original: {
    anomalies: [
      "Silueta inmóvil donde no había nadie",
      "Alguien más posó contigo al disparar",
      "Mirada oculta en la penumbra del fondo",
      "Presencia pegada a tu espalda en foto normal",
    ],
    verdicts: [
      "A lente limpio y sin alteraciones… el obturador congeló una figura que no estaba en la habitación cuando disparaste.",
      "La cámara registró una foto normal, pero algo aprovechó el instante exacto del obturador para hacerse visible.",
      "En una habitación aparentemente vacía, las sombras del fondo se curvaron alrededor de una silueta que te observaba en silencio.",
      "Juraste que estabas solo al sacar esta foto; el archivo digital insiste en que alguien respiraba detrás de ti.",
    ],
    whispers: [
      "«No mires detrás de ti… ya salió de la foto.»",
      "«Te escuché respirar justo antes del flash.»",
      "«No la borres. Ya sabe dónde estás.»",
      "«Llevo mirándote desde antes de que abrieras la cámara.»",
    ],
  },
  abismo: {
    anomalies: [
      "Silueta observando desde la oscuridad total",
      "Vacío vivo que devolvió la mirada al lente",
      "Sombra demasiado alta fundida con el fondo",
    ],
    verdicts: [
      "El abismo no solo oscureció la escena: algo abrió los ojos donde la luz dejó de llegar.",
      "En el borde más negro del encuadre la sombra se espesó hasta adoptar forma humana inmóvil.",
      "Cuanto más miras el fondo oscuro, más claro parece que la figura ya dio un paso hacia ti.",
    ],
    whispers: [
      "«Si apagas la luz, me verás sin el teléfono.»",
      "«No te diste la vuelta a tiempo.»",
      "«La oscuridad detrás de ti acaba de parpadear.»",
    ],
  },
  sangre: {
    anomalies: [
      "Presencia carmesí hambrienta tras el velo",
      "Rastro tibio donde nadie dejó huella",
      "Eco de un crimen que todavía respira aquí",
    ],
    verdicts: [
      "El tinte rojo reveló un contorno que sangra hacia la cámara como si quisiera cruzar el cristal.",
      "Algo en este cuarto reaccionó al espectro carmesí y acercó su rostro al momento del disparo.",
      "La escena conserva una fiebre violenta; la entidad marcada no parece querer dejarte salir.",
    ],
    whispers: [
      "«Sigo aquí. Todavía puedes oler el hierro.»",
      "«Tu pulso aceleró justo cuando me acerqué.»",
      "«No apagues la pantalla… me gusta verte temblar.»",
    ],
  },
  noir: {
    anomalies: [
      "Doble espectral parado en el contraluce",
      "Figura de archivo muerto congelada en plata",
      "Sombra independiente que no corresponde a nadie",
    ],
    verdicts: [
      "Al drenar el color, la fotografía expuso a un testigo pálido que llevaba minutos quieto en el encuadre.",
      "La sombra proyectada en la pared no coincide con tu postura: tiene los brazos extendidos hacia tu cuello.",
      "El grano monocromo atrapó un rostro borroso que desapareció en cuanto bajaste el teléfono.",
    ],
    whispers: [
      "«Tu sombra se movió un segundo después que tú.»",
      "«Ya estuve en otras fotos tuyas… nunca me viste.»",
      "«No acerques el zoom a mi cara.»",
    ],
  },
  nocturna: {
    anomalies: [
      "Entidad térmica helada en visión nocturna",
      "Ojos reflectantes acechando en la penumbra",
      "Silueta inmóvil detectada por el fósforo verde",
    ],
    verdicts: [
      "El visor nocturno captó un cuerpo más frío que el aire del cuarto inclinado silenciosamente hacia ti.",
      "Entre el ruido verde del sensor aparece una presencia que solo se mueve cuando dejas de grabar.",
      "La lectura nocturna confirmó movimiento a menos de dos metros de tu espalda durante el disparo.",
    ],
    whispers: [
      "«Te veo perfecto en la oscuridad.»",
      "«Camino detrás de ti sin hacer ruido.»",
      "«No enciendas la linterna. No te va a gustar.»",
    ],
  },
  vhs: {
    anomalies: [
      "Intruso grabado sobre cinta magnética maldita",
      "Fotograma corrupto con testigo no invitado",
      "Rostro distorsionado oculto entre líneas VHS",
    ],
    verdicts: [
      "La interferencia analógica ocurrió justo donde una silueta se superpuso a la realidad durante una décima de segundo.",
      "Las líneas de rastreo VHS se quebraron al pasar por una figura que parece mirar directo al televisor.",
      "Esta captura se comporta como cinta encontrada: alguien aparece más cerca cada vez que la vuelves a mirar.",
    ],
    whispers: [
      "«REC… esta cinta ya tiene tu nombre.»",
      "«Rebobina. Mira mejor la esquina.»",
      "«Si la compartes, también iré con ellos.»",
    ],
  },
  ectoplasma: {
    anomalies: [
      "Condensación espectral respirando cerca del lente",
      "Velo frío con contorno humano en suspensión",
      "Aparición fosforescente emergiendo del aire",
    ],
    verdicts: [
      "Una bruma helada se agrupó en forma de torso y rostro justo antes de que cayera el obturador.",
      "El resplandor ectoplásmico delató una presencia flotando pegada al borde del encuadre.",
      "La temperatura cayó en seco en el punto exacto donde el aire se espesó en una silueta.",
    ],
    whispers: [
      "«¿Sentiste ese escalofrío en la nuca?»",
      "«Estoy respirando el mismo aire que tú.»",
      "«Atravieso puertas cerradas.»",
    ],
  },
  ceniza: {
    anomalies: [
      "Espectro carbonizado al fondo de la escena",
      "Silueta de hollín que no pertenece a los vivos",
      "Sombra seca pegada a los muros del cuarto",
    ],
    verdicts: [
      "Entre la penumbra grisácea emergió una figura calcinada observando en silencio como si el lugar ardiera aún.",
      "El polvo suspendido en la foto dibujó el perfil de alguien que murió pidiendo ayuda sin sonido.",
      "Bajo la luz muerta de ceniza, algo inmóvil quedó grabado en la pared donde juras que no había nada.",
    ],
    whispers: [
      "«Todo huele a humo cuando me acerco.»",
      "«Deja una luz encendida esta noche.»",
      "«Nadie te va a oír si gritas.»",
    ],
  },
  ritual: {
    anomalies: [
      "Entidad invocada cruzando el umbral de la lente",
      "Presencia antigua atraída por el sello activo",
      "Testigo ocultista observando la ceremonia",
    ],
    verdicts: [
      "Al disparar con el sello ritual abierto, algo respondió desde el otro lado y quedó adherido a esta imagen.",
      "El encuadre actuó como puerta; la silueta capturada ya no está contenida detrás de la pantalla.",
      "Una voluntad hostil aceptó el llamado del obturador y dejó su marca sobre el archivo.",
    ],
    whispers: [
      "«Me abriste la puerta cuando apretaste el botón.»",
      "«El ritual ya terminó. Ahora me quedo.»",
      "«No rompas el círculo esta madrugada.»",
    ],
  },
  eclipse: {
    anomalies: [
      "Sombra nacida del eclipse acechando el cuarto",
      "Figura coronada de penumbra tras el halo rojo",
      "Entidad nocturna despierta bajo luz muerta",
    ],
    verdicts: [
      "Bajo el halo del eclipse, las sombras del cuarto cobraron peso propio y una de ellas te señaló.",
      "La penumbra eclipsada dejó ver una silueta parada inmóvil donde la luz natural debería haberla borrado.",
      "Algo antiguo aprovechó el instante de oscuridad total del obturador para posarse en tu encuadre.",
    ],
    whispers: [
      "«Cuando vuelva a oscurecer, estaré más cerca.»",
      "«No mires al espejo hasta el amanecer.»",
      "«El eclipse todavía no termina en tu cuarto.»",
    ],
  },
};

const OFFLINE_ENTITY_LORE: Record<ParanormalEntityId, OfflineLoreEntry> = {
  watcher_shoulder: {
    anomalies: [
      "Silueta inclinada detrás de tu {shoulder}",
      "Rostro en penumbra espiando por tu {shoulder}",
    ],
    verdicts: [
      "Alguien inclinó la cabeza justo detrás de tu {shoulder} en el instante exacto del disparo, demasiado cerca para que no lo sintieras.",
      "Detrás de tu {shoulder} quedó congelada una figura oscura que no estaba cuando te colocaste frente a la cámara.",
    ],
    whispers: [
      "«Estaba respirando justo sobre tu cuello.»",
      "«No gires la cabeza todavía.»",
    ],
  },
  doorway_lurker: {
    anomalies: [
      "Figura asomándose desde el borde {side}",
      "Mirada oculta vigilando desde el lado {side}",
    ],
    verdicts: [
      "Una silueta se asomó lentamente desde el borde {side} del encuadre, sujetando el margen mientras te observaba.",
      "Justo en el límite {side}, algo esperó a que miraras la pantalla para asomar el rostro hacia ti.",
    ],
    whispers: [
      "«Dejaste esa puerta entreabierta.»",
      "«Te estuve mirando desde el pasillo.»",
    ],
  },
  passing_wraith: {
    anomalies: [
      "Espectro cruzando el fondo por el lado {side}",
      "Sombra errante captada en movimiento tras de ti",
    ],
    verdicts: [
      "Una figura velada cruzó el fondo por el lado {side} sin emitir un solo paso; solo el obturador alcanzó a atraparla.",
      "Alguien pasó caminando detrás de ti por el flanco {side} mientras tomabas la foto.",
    ],
    whispers: [
      "«Pasé detrás de ti y ni siquiera parpadeaste.»",
      "«No estaba vacío ese pasillo.»",
    ],
  },
  tall_shadow_man: {
    anomalies: [
      "Hombre sombra inmóvil al fondo ({side})",
      "Silueta antinaturalmente alta observándote",
    ],
    verdicts: [
      "Una figura demasiado alta y sin rostro permaneció de pie en el sector {side}, mirándote fijamente sin moverse.",
      "Al fondo del encuadre ({side}) aparece un cuerpo alargado que absorbe la luz a su alrededor.",
    ],
    whispers: [
      "«Llevo parado en esa esquina toda la noche.»",
      "«Soy más alto que el marco de tu puerta.»",
    ],
  },
  ceiling_crawler: {
    anomalies: [
      "Presencia colgada desde lo alto del encuadre",
      "Rostro invertido observando desde el techo",
    ],
    verdicts: [
      "Algo descendió cabeza abajo desde el borde superior de la foto, con el cabello cayendo sobre tu encuadre.",
      "Nunca miras hacia arriba… pero esta foto captó una figura aferrada al techo observándote en silencio.",
    ],
    whispers: [
      "«No mires hacia el techo ahora.»",
      "«Desde arriba se escucha mejor tu corazón.»",
    ],
  },
  reaching_hands: {
    anomalies: [
      "Manos negras extendiéndose desde el lado {side}",
      "Garras de sombra intentando alcanzarte",
    ],
    verdicts: [
      "Un par de manos oscuras surgieron desde el borde {side} intentando rozarte justo antes de que cerrara el obturador.",
      "Desde la penumbra {side} se alargaron dedos huesudos hacia el centro de la escena.",
    ],
    whispers: [
      "«Casi logro tocarte el brazo.»",
      "«Un segundo más y te habría sujetado.»",
    ],
  },
  bloody_handprint: {
    anomalies: [
      "Huella sangrienta marcada desde adentro del lente",
      "Palma espectral presionada contra el cristal",
    ],
    verdicts: [
      "Una mano ensangrentada quedó estampada contra el borde {side}, como si alguien golpeara desde el otro lado de la foto.",
      "El cristal del lente registró una palma fresca que no existe en la superficie de tu teléfono.",
    ],
    whispers: [
      "«Sácame de aquí. Estoy del otro lado del vidrio.»",
      "«Limpiaste la pantalla… pero la marca sigue ahí.»",
    ],
  },
};

const OFFLINE_FACE_WHISPERS: Record<Exclude<FaceEffectMode, "off">, string> = {
  possessed: "«Esos ya no son tus ojos en la fotografía.»",
  smile: "«Sigue sonriendo… aunque ya no quieras hacerlo.»",
  wraith: "«Algo vacío ocupó tu rostro por un segundo.»",
  demon: "«No lo invocaste tú. Él te eligió a ti.»",
  skull: "«Debajo de la piel, todos sonreímos igual.»",
  faceless: "«Te buscamos en la foto, pero ya no tenías rostro.»",
};

function formatSideTokens(
  text: string,
  side?: EntityAnchorSide | null,
): string {
  const sideText =
    side === "left"
      ? "izquierdo"
      : side === "right"
        ? "derecho"
        : side === "top"
          ? "superior"
          : "del fondo";
  const shoulderText =
    side === "left"
      ? "hombro izquierdo"
      : side === "right"
        ? "hombro derecho"
        : "espalda";
  return text
    .replace(/\{side\}/g, sideText)
    .replace(/\{shoulder\}/g, shoulderText);
}

export function resolveOfflineSpectralPhase(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour >= 0 && hour < 4) return "03:00 · HORA MALDITA";
  if (hour >= 21 || hour < 6) return "ACECHO NOCTURNO · SEÑAL ALTA";
  if (hour >= 18) return "PENUMBRA · SUSURROS ACTIVOS";
  return "SOMBRA A PLENA LUZ · ECO OCULTO";
}

export function pickOfflineHorrorLore(params: {
  readonly filterId: string;
  readonly seed: number;
  readonly entityId?: ParanormalEntityId | null;
  readonly entitySide?: EntityAnchorSide | null;
  readonly faceEffect?: FaceEffectMode;
}): {
  readonly anomalyType: string;
  readonly verdict: string;
  readonly whisper: string;
} {
  const { filterId, seed, entityId, entitySide, faceEffect } = params;
  const filterEntry = Object.hasOwn(OFFLINE_FILTER_LORE, filterId)
    ? OFFLINE_FILTER_LORE[filterId]
    : OFFLINE_FILTER_LORE.abismo;
  const entityEntry =
    entityId && Object.hasOwn(OFFLINE_ENTITY_LORE, entityId)
      ? OFFLINE_ENTITY_LORE[entityId]
      : null;

  const pick = (list: readonly string[], offset: number): string =>
    list[Math.abs(seed + offset) % list.length];

  const anomalyRaw = entityEntry
    ? pick(entityEntry.anomalies, 3)
    : pick(filterEntry.anomalies, 3);
  let verdictRaw = entityEntry
    ? pick(entityEntry.verdicts, 7)
    : pick(filterEntry.verdicts, 7);

  if (entityEntry && filterId === "original") {
    verdictRaw = `A lente limpio y sin alteraciones… ${verdictRaw.charAt(0).toLowerCase()}${verdictRaw.slice(1)}`;
  }

  let whisper = entityEntry
    ? pick(entityEntry.whispers, 11)
    : pick(filterEntry.whispers, 11);
  if (
    faceEffect &&
    faceEffect !== "off" &&
    Object.hasOwn(OFFLINE_FACE_WHISPERS, faceEffect)
  ) {
    whisper = OFFLINE_FACE_WHISPERS[faceEffect];
  }

  return {
    anomalyType: formatSideTokens(anomalyRaw, entitySide),
    verdict: formatSideTokens(verdictRaw, entitySide),
    whisper,
  };
}

export interface EntityLoreTemplate {
  readonly resonanceBonus: number;
  readonly anomalies: readonly string[];
  readonly verdicts: readonly string[];
  readonly whispers: readonly string[];
}

const SIDE_PHRASES: Readonly<Record<string, string>> = {
  left: "por tu lado izquierdo",
  right: "por tu lado derecho",
  top: "desde lo alto del encuadre",
  background: "en lo profundo del fondo",
};

const SHOULDER_PHRASES: Readonly<Record<string, string>> = {
  left: "detrás de tu hombro izquierdo",
  right: "detrás de tu hombro derecho",
  top: "justo encima de tu cabeza",
  background: "detrás de ti en la penumbra",
};

export const ENTITY_LORE_PROFILES: Readonly<
  Record<string, EntityLoreTemplate>
> = {
  watcher_shoulder: {
    resonanceBonus: 1.5,
    anomalies: [
      "Silueta inmóvil observándote {shoulder}",
      "Rostro en penumbra asomado {shoulder}",
      "Presencia silenciosa inclinada {shoulder}",
    ],
    verdicts: [
      "Justo {shoulder} quedó congelada una figura inmóvil mirándote en silencio cuando disparaste.",
      "No había nadie contigo, pero una cabeza inclinada emergió de la sombra {shoulder}.",
      "La cámara captó un cuerpo delgado observándote demasiado cerca {shoulder}.",
    ],
    whispers: [
      "«No gires la cabeza… sigo {shoulder}.»",
      "«Casi rozo tu hombro cuando sonreíste.»",
      "«Quédate quieto. Me gusta verte desde atrás.»",
    ],
  },
  doorway_lurker: {
    resonanceBonus: 1.6,
    anomalies: [
      "Acechador asomándose {side}",
      "Figura con dedos largos espiando {side}",
      "Sombra inclinada entrando {side}",
    ],
    verdicts: [
      "Algo se asomó lentamente {side}, sujetando el borde de la escena justo cuando disparaste.",
      "Una silueta antinaturalmente delgada te espiaba {side} antes de ocultarse otra vez.",
      "El borde del cuadro atrapó una cabeza ladeada observándote {side}.",
    ],
    whispers: [
      "«Pensaste que no me verías asomarme {side}.»",
      "«Solo quería ver qué hacías despierto tan tarde.»",
      "«Si miras el marco de la puerta, volveré a asomarme.»",
    ],
  },
  passing_wraith: {
    resonanceBonus: 1.7,
    anomalies: [
      "Espectro velado cruzando {side}",
      "Aparición en movimiento pasando detrás de ti",
      "Sombra errante deslizándose por el fondo",
    ],
    verdicts: [
      "En el instante exacto del disparo, una figura envuelta en bruma cruzó el fondo sin hacer ruido.",
      "El obturador congeló el rastro borroso de un espectro desplazándose {side}.",
      "Alguien pasó caminando detrás de ti en completo silencio; sus pasos nunca tocaron el suelo.",
    ],
    whispers: [
      "«Pasé detrás de ti… y ni siquiera lo sentiste.»",
      "«Recorro esta habitación cada noche a la misma hora.»",
      "«En la siguiente foto estaré un poco más cerca.»",
    ],
  },
  tall_shadow_man: {
    resonanceBonus: 1.9,
    anomalies: [
      "Hombre sombra inmóvil de pie {side}",
      "Figura demasiado alta esperando en la oscuridad",
      "Presencia erguida vigilándote a distancia",
    ],
    verdicts: [
      "De pie y completamente quieto {side}, una silueta demasiado alta te observaba desde el fondo.",
      "En la parte más oscura de la escena permanece erguida una figura negra que no proyecta sombra.",
      "No se movió ni un centímetro: el hombre sombra lleva rato parado {side} mirándote fijamente.",
    ],
    whispers: [
      "«Llevo parado en ese rincón mucho antes de que llegaras.»",
      "«No te acerques a la esquina oscura {side}.»",
      "«Cuando apagues la luz, daré el primer paso.»",
    ],
  },
  ceiling_crawler: {
    resonanceBonus: 2.0,
    anomalies: [
      "Presencia colgando {side}",
      "Figura invertida mirándote desde arriba",
      "Manos descendiendo desde la sombra del techo",
    ],
    verdicts: [
      "Nunca miras hacia arriba… pero algo descendió en silencio {side} justo al disparar.",
      "Desde el borde superior asoman una silueta y dedos huesudos observándote boca abajo.",
      "La presencia no estaba en el suelo: se aferraba a la penumbra {side} sobre tu cabeza.",
    ],
    whispers: [
      "«Nunca miras el techo antes de dormir…»",
      "«Desde arriba puedo ver todo lo que haces.»",
      "«No levantes la vista ahora mismo.»",
    ],
  },
  reaching_hands: {
    resonanceBonus: 1.7,
    anomalies: [
      "Manos saliendo de la penumbra {side}",
      "Dedos espectrales intentando alcanzarte {side}",
      "Garra de sombra extendiéndose desde el borde",
    ],
    verdicts: [
      "Desde el rincón oscuro {side}, unas manos pálidas se extendieron hacia ti durante el disparo.",
      "Un segundo más tarde y esos dedos que emergen {side} habrían tocado tu espalda.",
      "La penumbra {side} se abrió para dejar pasar manos manchadas buscando aferrarse al encuadre.",
    ],
    whispers: [
      "«Estuve a centímetros de tocar tu hombro.»",
      "«Dame la mano… hace frío aquí en lo oscuro.»",
      "«Mis dedos quedaron marcados al borde de tu foto.»",
    ],
  },
  bloody_handprint: {
    resonanceBonus: 1.6,
    anomalies: [
      "Huella de mano ensangrentada impresa {side}",
      "Palma espectral presionada contra el lente",
      "Marca carmesí dejada desde el otro lado",
    ],
    verdicts: [
      "Una palma ensangrentada quedó apoyada {side} como si alguien intentara salir desde dentro de la foto.",
      "No había nada frente al cristal: la huella carmesí apareció impresa {side} al revelarse el cuadro.",
      "Algo golpeó suavemente desde el otro lado dejando su mano marcada {side}.",
    ],
    whispers: [
      "«Déjame salir… estoy golpeando del otro lado.»",
      "«Mi mano sigue apoyada donde apuntaste la cámara.»",
      "«La sangre no está en el vidrio. Está detrás de ti.»",
    ],
  },
};

export const FACE_CURSE_WHISPERS: Readonly<Record<string, readonly string[]>> =
  {
    possessed: [
      "«Esos ojos negros ya no son tuyos…»",
      "«Algo ocupó tu reflejo mientras mirabas el lente.»",
      "«Esos ya no son tus ojos en la fotografía.»",
    ],
    smile: [
      "«Sigue sonriendo… aunque ya no quieras hacerlo.»",
      "«Esa sonrisa no era tuya cuando disparaste.»",
    ],
    wraith: [
      "«Tu rostro comenzó a vaciarse frente a la cámara.»",
      "«El espectro tomó prestada tu cara por un segundo.»",
      "«Algo vacío ocupó tu rostro por un segundo.»",
    ],
    demon: [
      "«No lo invocaste tú. Él te eligió a ti.»",
      "«Los cuernos no salieron en el espejo, solo en la foto.»",
    ],
    skull: [
      "«Debajo de la piel, todos sonreímos igual.»",
      "«La cámara vio lo que quedará de ti.»",
    ],
    faceless: [
      "«Te buscamos en la foto, pero ya no tenías rostro.»",
      "«Tu cara se quedó del otro lado del lente.»",
    ],
  };

export function formatEntityLoreText(template: string, side: string): string {
  const safeSide = Object.hasOwn(SIDE_PHRASES, side)
    ? SIDE_PHRASES[side]
    : SIDE_PHRASES.background;
  const safeShoulder = Object.hasOwn(SHOULDER_PHRASES, side)
    ? SHOULDER_PHRASES[side]
    : SHOULDER_PHRASES.background;
  return template
    .replaceAll("{side}", safeSide)
    .replaceAll("{shoulder}", safeShoulder);
}

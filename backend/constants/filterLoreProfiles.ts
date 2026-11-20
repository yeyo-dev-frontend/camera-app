import type { FilterLoreProfile } from "../types/domain.ts";

export const FILTER_LORE_PROFILES: Readonly<Record<string, FilterLoreProfile>> =
  {
    original: {
      resonanceBonus: 0.4,
      anomalies: [
        "Alteración sutil en espectro visible",
        "Sombra periférica no atribuible a la óptica",
      ],
      verdicts: [
        "Aun sin filtros espectrales, el sensor registró micro-fluctuaciones lumínicas en las sombras.",
        "La captura parece limpia a simple vista, pero la firma de imagen muestra interferencia de baja frecuencia.",
      ],
    },
    abismo: {
      resonanceBonus: 1.8,
      anomalies: [
        "Densidad de vacío anómala en zonas oscuras",
        "Absorción fotónica localizada",
      ],
      verdicts: [
        "El contraste abismal revela una masa de sombra que absorbe más luz de la esperada por el sensor.",
        "Se detecta compresión anormal en los canales oscuros, compatible con presencia estática.",
      ],
    },
    sangre: {
      resonanceBonus: 2.7,
      anomalies: [
        "Resonancia térmica carmesí de alta energía",
        "Rastro bio-espectral en banda roja",
      ],
      verdicts: [
        "El canal carmesí presenta saturación localizada y caída térmica brusca en el encuadre.",
        "Patrón hemático activo: la lectura electromagnética supera el umbral habitual.",
      ],
    },
    noir: {
      resonanceBonus: 1.9,
      anomalies: [
        "Silueta de halación argéntica",
        "Contraste espectral en emulsión monocroma",
      ],
      verdicts: [
        "Al eliminar la distracción cromática, emergen contornos densos en el grano de luminancia.",
        "La matriz de plata aisló una estructura geométrica oculta en el ruido de fondo.",
      ],
    },
    nocturna: {
      resonanceBonus: 3.1,
      anomalies: [
        "Fósforo infrarrojo excitado por fuente fría",
        "Eco luminiscente en espectro IR",
      ],
      verdicts: [
        "El barrido infrarrojo captó reflexión directa sin fuente de calor biológica visible.",
        "Alta actividad en banda verde fosforada; se recomienda cautela en el entorno.",
      ],
    },
    vhs: {
      resonanceBonus: 2.5,
      anomalies: [
        "Desfase cromático por interferencia magnética",
        "Distorsión de cabezal por pulso EMF",
      ],
      verdicts: [
        "El desplazamiento RGB coincide con una descarga electromagnética cercana al lente.",
        "Las líneas de barrido muestran corrupción sincrónica típica de anomalías cinéticas.",
      ],
    },
    ectoplasma: {
      resonanceBonus: 3.3,
      anomalies: [
        "Condensación ionizada en banda cian",
        "Vórtice de vapor ectoplásmico",
      ],
      verdicts: [
        "El filtro Ectoplasma detectó partículas en suspensión con carga electromagnética.",
        "Resonancia espectral crítica en el canal cian: posible materialización parcial.",
      ],
    },
    ceniza: {
      resonanceBonus: 2.4,
      anomalies: [
        "Partículas estáticas en suspensión",
        "Velo de luminancia fría en segundo plano",
      ],
      verdicts: [
        "La emulsión Ceniza expuso una neblina estática que no corresponde a polvo ambiental.",
        "Dispersión lumínica homogénea asociada a descenso súbito de temperatura.",
      ],
    },
    ritual: {
      resonanceBonus: 2.9,
      anomalies: [
        "Sello térmico residual de catacumba",
        "Armónico infrasónico de baja frecuencia",
      ],
      verdicts: [
        "El filtro Ritual revela radiación residual adherida a las superficies del entorno.",
        "Lectura compatible con eco acústico de 18.9 Hz atrapado en el recinto.",
      ],
    },
    eclipse: {
      resonanceBonus: 3.4,
      anomalies: [
        "Curvatura espectral en banda ultravioleta",
        "Anomalía de sombra convergente",
      ],
      verdicts: [
        "La matriz Eclipse detectó radiación en el borde ultravioleta con fuerte distorsión de fase.",
        "Interferencia electromagnética severa concentrada en el centro del encuadre.",
      ],
    },
  };

import React from "react";
import {
  Activity,
  Biohazard,
  Bomb,
  Brain,
  Cpu,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  HeartPulse,
  KeyRound,
  Layers,
  Lock,
  Package,
  Radar,
  Radio,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Syringe,
  Terminal,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react";

export const ICON_OPTIONS: Array<{
  key: string;
  label: string;
  component: React.ComponentType<{ className?: string }>;
}> = [
  { key: "cpu", label: "CPU / Neural", component: Cpu },
  { key: "zap", label: "Energia / Choque", component: Zap },
  { key: "crosshair", label: "Mira / Precisão", component: Crosshair },
  { key: "shield", label: "Blindagem / Defesa", component: Shield },
  { key: "eye", label: "Óptica / Visão", component: Eye },
  { key: "eye-off", label: "Furtividade", component: EyeOff },
  { key: "terminal", label: "Hacking / Terminal", component: Terminal },
  { key: "radar", label: "Varredura / Sensor", component: Radar },
  { key: "sword", label: "Lâmina / Corpo a Corpo", component: Sword },
  { key: "flame", label: "Térmico / Impulso", component: Flame },
  { key: "brain", label: "Sinapse / Mental", component: Brain },
  { key: "lock", label: "Trava / Sabotagem", component: Lock },
  { key: "wifi", label: "Rede / Sinal", component: Wifi },
  { key: "radio", label: "Frequência / Drone", component: Radio },
  { key: "heart-pulse", label: "Médico / Bio", component: HeartPulse },
  { key: "syringe", label: "Injetor / Estimulante", component: Syringe },
  { key: "activity", label: "Pulso / Sistema", component: Activity },
  { key: "wrench", label: "Engenharia / Braço", component: Wrench },
  { key: "package", label: "Suprimento / Munição", component: Package },
  { key: "database", label: "Dados / Chip", component: Database },
  { key: "bomb", label: "Explosivo", component: Bomb },
  { key: "biohazard", label: "Químico / Tóxico", component: Biohazard },
  { key: "skull", label: "Letal / Crítico", component: Skull },
  { key: "key", label: "Acesso / Breach", component: KeyRound },
  { key: "gauge", label: "Overclock", component: Gauge },
  { key: "layers", label: "Subdérmico", component: Layers },
  { key: "sparkles", label: "Especial", component: Sparkles },
];

export function DynamicIcon({
  name,
  className = "w-4 h-4",
}: {
  name?: string;
  className?: string;
}) {
  const found = ICON_OPTIONS.find((item) => item.key === name);
  const IconComp = found ? found.component : Cpu;
  return <IconComp className={className} />;
}

export function formatTimestampPt(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function formatEddies(amount: number): string {
  return `€$ ${Math.round(amount).toLocaleString("pt-BR")}`;
}

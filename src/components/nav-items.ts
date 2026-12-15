import {
  CalendarDays, ClipboardList, Dices, Home, Images, Trees, UsersRound, UtensilsCrossed, Wallet,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/chacara", label: "A Chácara", icon: Trees },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/participantes", label: "Participantes", icon: UsersRound },
  { href: "/alimentacao", label: "Alimentação e compras", short: "Comida", icon: UtensilsCrossed },
  { href: "/programacao", label: "Programação", icon: CalendarDays },
  { href: "/tarefas", label: "Divisão de tarefas", short: "Tarefas", icon: ClipboardList },
  { href: "/jogos", label: "Jogos e brincadeiras", short: "Jogos", icon: Dices },
  { href: "/galeria", label: "Galeria da família", short: "Galeria", icon: Images },
] as const;

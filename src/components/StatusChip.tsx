import { Chip } from "./ui";
import { INSTALLMENT_STATUS_LABEL, PARTICIPANT_STATUS_LABEL, type InstallmentStatus, type ParticipantStatus } from "@/lib/finance";

const P_TONE: Record<ParticipantStatus, "green" | "solid" | "alert" | "warn" | "neutral"> = {
  quitado: "solid",
  em_andamento: "green",
  atrasado: "alert",
  nao_iniciado: "warn",
  sem_valor: "neutral",
  nao_pagante: "neutral",
};
const I_TONE: Record<InstallmentStatus, "green" | "solid" | "alert" | "warn" | "neutral"> = {
  paga: "solid",
  parcial: "warn",
  atrasada: "alert",
  a_vencer: "neutral",
};

export function ParticipantStatusChip({ status }: { status: ParticipantStatus }) {
  return <Chip tone={P_TONE[status]}>{PARTICIPANT_STATUS_LABEL[status]}</Chip>;
}
export function InstallmentStatusChip({ status }: { status: InstallmentStatus }) {
  return <Chip tone={I_TONE[status]}>{INSTALLMENT_STATUS_LABEL[status]}</Chip>;
}

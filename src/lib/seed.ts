import { AppData } from "./types";
import { toISODate } from "./utils";

/** Workspace limpo para contas novas reais (sem dados fictícios da Mariana). */
export function createEmptyData(email?: string | null): AppData {
  const defaultName = email
    ? email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : "Seu consultório";

  return {
    version: 1,
    settings: {
      practitionerName: defaultName,
      crp: "",
      city: "",
      clinicName: "",
      clientTerm: "Paciente",
      pixKey: "",
      defaultFee: 200,
      sessionDuration: 50,
      chargeNoShow: false,
      startHour: 8,
      endHour: 18,
      workDays: [1, 2, 3, 4, 5],
      onlineLink: "",
    },
    patients: [],
    recurringSlots: [],
    sessions: [],
    payments: [],
  };
}

export function createSeedData(): AppData {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const daysAgo = (n: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() - n);
    return toISODate(d);
  };

  const todayISO = toISODate(today);
  const tomorrowISO = toISODate(tomorrow);
  const currentMonth = todayISO.slice(0, 7);

  return {
    version: 1,
    settings: {
      practitionerName: "Mariana Duarte",
      crp: "06/00000",
      city: "São Paulo",
      clinicName: "Consultório Mariana Duarte",
      clientTerm: "Paciente",
      pixKey: "mariana.duarte@exemplo.com.br",
      defaultFee: 200,
      sessionDuration: 50,
      chargeNoShow: true,
      startHour: 8,
      endHour: 18,
      workDays: [1, 2, 3, 4, 5],
      onlineLink: "https://meet.google.com/exemplo-sala",
    },
    patients: [
      {
        id: "p_helena",
        name: "Helena Prado",
        phone: "(11) 98888-1001",
        email: "helena.prado@exemplo.com",
        cpf: "12345678901",
        birthDate: "1992-05-14",
        fee: 200,
        paymentType: "particular",
        status: "ativo",
        startDate: daysAgo(120),
        notes:
          "Prefere horários pela manhã. Atendimento online às terças. Lembrete: combinamos revisar rotina de sono no fim do mês.",
      },
      {
        id: "p_lucas",
        name: "Lucas Andrade",
        phone: "(11) 98888-1002",
        email: "carla.andrade@exemplo.com",
        cpf: "23456789012",
        birthDate: "2012-09-02",
        guardianName: "Carla Andrade",
        guardianCpf: "34567890123",
        fee: 180,
        paymentType: "particular",
        status: "ativo",
        startDate: daysAgo(90),
        notes:
          "Atendimento presencial. Recibo no nome da mãe (Carla Andrade). Combinado retornar contato escolar na próxima semana.",
      },
      {
        id: "p_leticia",
        name: "Letícia Ramos",
        phone: "(11) 98888-1003",
        email: "leticia.ramos@exemplo.com",
        cpf: "45678901234",
        birthDate: "1988-11-22",
        fee: 220,
        paymentType: "particular",
        status: "ativo",
        startDate: daysAgo(200),
        notes:
          "Pagamento sempre até o dia 5. Emite recibo mensal para Receita Saúde.",
      },
      {
        id: "p_caio",
        name: "Caio Fonseca",
        phone: "(11) 98888-1004",
        email: "caio.fonseca@exemplo.com",
        cpf: "56789012345",
        birthDate: "1995-03-19",
        fee: 180,
        paymentType: "particular",
        status: "ativo",
        startDate: daysAgo(60),
        notes:
          "Horário quinzenal às quintas. Avisado sobre política de falta sem aviso com 24h.",
      },
      {
        id: "p_vera",
        name: "Vera Monteiro",
        phone: "(11) 98888-1005",
        email: "vera.monteiro@exemplo.com",
        cpf: "67890123456",
        birthDate: "1979-07-08",
        fee: 160,
        paymentType: "convenio",
        status: "pausa",
        startDate: daysAgo(150),
        notes: "Em pausa temporária por viagem a trabalho. Retorno previsto em 30 dias.",
      },
    ],
    recurringSlots: [
      {
        id: "r_1",
        patientId: "p_leticia",
        dayOfWeek: 1,
        time: "09:00",
        modality: "presencial",
        frequency: "semanal",
      },
      {
        id: "r_2",
        patientId: "p_helena",
        dayOfWeek: 2,
        time: "10:00",
        modality: "online",
        frequency: "semanal",
      },
      {
        id: "r_3",
        patientId: "p_lucas",
        dayOfWeek: 2,
        time: "15:00",
        modality: "presencial",
        frequency: "semanal",
      },
      {
        id: "r_4",
        patientId: "p_leticia",
        dayOfWeek: 3,
        time: "11:00",
        modality: "online",
        frequency: "semanal",
      },
      {
        id: "r_5",
        patientId: "p_caio",
        dayOfWeek: 4,
        time: "14:00",
        modality: "online",
        frequency: "quinzenal",
      },
      {
        id: "r_6",
        patientId: "p_helena",
        dayOfWeek: 5,
        time: "10:00",
        modality: "online",
        frequency: "semanal",
      },
    ],
    sessions: [
      {
        id: "s_1",
        patientId: "p_leticia",
        date: todayISO,
        time: "08:00",
        modality: "presencial",
        status: "realizada",
        priceSnapshot: 220,
        quickNote: "Sessão concluída normalmente.",
      },
      {
        id: "s_2",
        patientId: "p_helena",
        date: todayISO,
        time: "10:00",
        modality: "online",
        status: "agendada",
        priceSnapshot: 200,
        quickNote: "Confirmar se houve retorno sobre a nova rotina.",
      },
      {
        id: "s_3",
        patientId: "p_lucas",
        date: todayISO,
        time: "15:00",
        modality: "presencial",
        status: "agendada",
        priceSnapshot: 180,
      },
      {
        id: "s_4",
        patientId: "p_caio",
        date: tomorrowISO,
        time: "14:00",
        modality: "online",
        status: "agendada",
        priceSnapshot: 180,
      },
      {
        id: "s_5",
        patientId: "p_helena",
        date: daysAgo(7),
        time: "10:00",
        modality: "online",
        status: "realizada",
        priceSnapshot: 200,
      },
      {
        id: "s_6",
        patientId: "p_lucas",
        date: daysAgo(7),
        time: "15:00",
        modality: "presencial",
        status: "realizada",
        priceSnapshot: 180,
      },
      {
        id: "s_7",
        patientId: "p_caio",
        date: daysAgo(5),
        time: "14:00",
        modality: "online",
        status: "falta_cobrada",
        priceSnapshot: 180,
        quickNote: "Falta sem aviso prévio.",
      },
      {
        id: "s_8",
        patientId: "p_leticia",
        date: daysAgo(6),
        time: "09:00",
        modality: "presencial",
        status: "realizada",
        priceSnapshot: 220,
      },
    ],
    payments: [
      {
        id: "pay_1",
        patientId: "p_leticia",
        month: currentMonth,
        amount: 440,
        status: "pago",
        paidAt: daysAgo(2),
        receiptStatus: "pendente",
        description: "Sessões do mês",
      },
      {
        id: "pay_2",
        patientId: "p_helena",
        month: currentMonth,
        amount: 400,
        status: "pendente",
        receiptStatus: "pendente",
        description: "Fechamento mensal",
      },
    ],
  };
}

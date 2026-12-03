import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "../api/client";
import { Accordion, Button, Card, Field, LoadingLabel, Message, ScreenLayout } from "../components/ui";

function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function shortTime(value) {
  return String(value || "").slice(0, 5);
}

const FILTER_DAYS = [
  { id: "domingo", name: "Domingo" },
  { id: "segunda-feira", name: "Segunda-feira" },
  { id: "terca-feira", name: "Terça-feira" },
  { id: "quarta-feira", name: "Quarta-feira" },
  { id: "quinta-feira", name: "Quinta-feira" },
  { id: "sexta-feira", name: "Sexta-feira" },
  { id: "sabado", name: "Sábado" },
];

export default function CombinedReservationScreen({ params = {}, navigateTab, onBack }) {
  const [laboratories, setLaboratories] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [labId, setLabId] = useState(params.IdLab ? String(params.IdLab) : "");
  const [quantities, setQuantities] = useState(() => params.IdEquip ? { [String(params.IdEquip)]: "1" } : {});
  const [date, setDate] = useState(today());
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("09:00");
  const [people, setPeople] = useState("1");
  const [draftName, setDraftName] = useState("");
  const [draftDay, setDraftDay] = useState("");
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");
  const [filters, setFilters] = useState({ name: "", day: "", start: "", end: "" });
  const [schedule, setSchedule] = useState(null);
  const [openSection, setOpenSection] = useState(null);
  const [showLabFilters, setShowLabFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api.laboratories(), api.equipment()])
      .then(([labs, items]) => {
        if (!active) return;
        setLaboratories(labs);
        setEquipment(items);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!labId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setSchedule(null);
      setScheduleError("");
      return undefined;
    }
    let active = true;
    setScheduleError("");
    api.labSchedule(labId, date)
      .then((result) => { if (active) setSchedule(result); })
      .catch((err) => { if (active) setScheduleError(err.message); });
    return () => { active = false; };
  }, [labId, date]);

  const visibleLaboratories = laboratories.filter((lab) => {
    if (filters.name && !normalize(lab.NomeLab).includes(normalize(filters.name))) return false;
    if (filters.day && !(lab.DiasDispos || []).some((day) => normalize(day.Dia).startsWith(normalize(filters.day).replace("-feira", "")))) return false;
    if (filters.start && filters.end) {
      if (shortTime(lab.HoraEntrada) > filters.start || shortTime(lab.HoraSaida) < filters.end) return false;
    }
    return true;
  });

  const selectedLaboratory = laboratories.find((lab) => String(lab.IdLab) === labId);
  const selectedEquipmentCount = Object.values(quantities).filter((quantity) => Number(quantity) > 0).length;

  function setEquipmentQuantity(id, value, maximum) {
    const digits = String(value).replace(/[^0-9]/g, "");
    const quantity = digits === "" ? "0" : String(Math.min(Number(digits), Number(maximum || 0)));
    setQuantities((current) => ({ ...current, [String(id)]: quantity }));
  }

  function applyFilters() {
    setFilters({ name: draftName.trim(), day: draftDay, start: draftStart, end: draftEnd });
  }

  function clearFilters() {
    setDraftName("");
    setDraftDay("");
    setDraftStart("");
    setDraftEnd("");
    setFilters({ name: "", day: "", start: "", end: "" });
  }

  function toggleSection(section) {
    setOpenSection((current) => current === section ? null : section);
  }

  async function submit() {
    setError("");
    setSuccess("");
    setBusy(true);
    const selectedEquipment = equipment
      .map((item) => ({ IdEquip: item.IdEquip, Quantidade: Number(quantities[String(item.IdEquip)] || 0) }))
      .filter((item) => item.Quantidade > 0);
    try {
      await api.reserveComplete({
        IdLab: Number(labId),
        DataReserva: date,
        HoraEntrada: start,
        HoraSaida: end,
        QuantidadePessoas: Number(people),
        equipamentos: selectedEquipment,
      });
      setSuccess("Reserva de laboratório e equipamentos confirmada.");
      setQuantities({});
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenLayout title="Reservar laboratório e equipamentos" activeTab="NovaReserva" onNavigateTab={navigateTab} onBack={onBack}>
      <Text style={{ color: "#666666", lineHeight: 20 }}>Abra cada etapa para preencher sua reserva. Os equipamentos são opcionais.</Text>
      {loading ? <LoadingLabel /> : null}
      <Message error>{error}</Message>
      <Message>{success}</Message>

      <Accordion
        step="1"
        title="Selecionar laboratório"
        summary={selectedLaboratory?.NomeLab || "Toque para escolher"}
        expanded={openSection === "laboratory"}
        onPress={() => toggleSection("laboratory")}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showLabFilters }}
          onPress={() => setShowLabFilters((visible) => !visible)}
          style={{ minHeight: 40, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: "#d0d0d0", borderRadius: 4 }}
        >
          <Text style={{ color: "#2f6385", fontSize: 14, fontWeight: "600" }}>{showLabFilters ? "Ocultar filtros" : "Filtrar laboratórios"}</Text>
          <Text style={{ color: "#2f6385", fontSize: 16 }}>{showLabFilters ? "−" : "+"}</Text>
        </Pressable>
        {showLabFilters ? (
          <Card>
            <Field label="Nome do laboratório" value={draftName} onChangeText={setDraftName} placeholder="Ex.: Laboratório 01" />
            <View style={{ gap: 7 }}>
              <Text style={{ color: "#304352", fontSize: 13, fontWeight: "700" }}>Dia da semana</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
                <Pressable onPress={() => setDraftDay("")} style={{ padding: 8, borderRadius: 4, backgroundColor: draftDay ? "#f1f1f1" : "#e6eef3" }}>
                  <Text style={{ color: draftDay ? "#555555" : "#2f6385", fontWeight: "600" }}>Todos</Text>
                </Pressable>
                {FILTER_DAYS.map((day) => (
                  <Pressable key={day.id} onPress={() => setDraftDay(day.id)} style={{ padding: 8, borderRadius: 4, backgroundColor: draftDay === day.id ? "#e6eef3" : "#f1f1f1" }}>
                    <Text style={{ color: draftDay === day.id ? "#2f6385" : "#555555", fontWeight: "600" }}>{day.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><Field label="Disponível a partir de" value={draftStart} onChangeText={setDraftStart} placeholder="08:00" /></View>
              <View style={{ flex: 1 }}><Field label="Disponível até" value={draftEnd} onChangeText={setDraftEnd} placeholder="17:00" /></View>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}><Button title="Aplicar" onPress={applyFilters} /></View>
              <View style={{ flex: 1 }}><Button title="Limpar" onPress={clearFilters} secondary /></View>
            </View>
          </Card>
        ) : null}
        {visibleLaboratories.map((lab) => {
          const selected = String(lab.IdLab) === labId;
          return (
            <Pressable
              key={lab.IdLab}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setLabId(String(lab.IdLab));
                setSuccess("");
                setOpenSection("schedule");
              }}
            >
              <Card style={selected ? { borderColor: "#3679a6", backgroundColor: "#f2f6f8" } : null}>
                <Text style={{ color: "#333333", fontSize: 15, fontWeight: "700" }}>{lab.NomeLab}{selected ? "  ✓" : ""}</Text>
                <Text style={{ color: "#666666" }}>Funcionamento: {shortTime(lab.HoraEntrada)}–{shortTime(lab.HoraSaida)}</Text>
                <Text style={{ color: "#666666" }}>Dias: {(lab.DiasDispos || []).map((day) => day.Dia).join(", ") || "Consulte a disponibilidade"}</Text>
              </Card>
            </Pressable>
          );
        })}
        {!loading && visibleLaboratories.length === 0 ? <Text style={{ color: "#666666" }}>Nenhum laboratório corresponde aos filtros.</Text> : null}
      </Accordion>

      <Accordion
        step="2"
        title="Selecionar data e horário"
        summary={`${date} · ${start}–${end}`}
        expanded={openSection === "schedule"}
        onPress={() => toggleSection("schedule")}
      >
        {!labId ? <Message error>Selecione um laboratório para consultar os horários.</Message> : null}
        <Field label="Data da reserva (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Horário de início" value={start} onChangeText={setStart} placeholder="08:00" /></View>
          <View style={{ flex: 1 }}><Field label="Horário de término" value={end} onChangeText={setEnd} placeholder="09:00" /></View>
        </View>
        <Field label="Quantidade de pessoas" value={people} onChangeText={setPeople} placeholder="1" keyboardType="number-pad" />
        {schedule?.funcionamento ? <Text style={{ color: "#666666" }}>Funcionamento do laboratório: {shortTime(schedule.funcionamento.inicio)}–{shortTime(schedule.funcionamento.fim)}</Text> : null}
        {scheduleError ? <Message error>{scheduleError}</Message> : null}
        {schedule?.ocupados?.length ? (
          <Card>
            <Text style={{ color: "#304352", fontWeight: "700" }}>Horários já ocupados</Text>
            {schedule.ocupados.map((time, index) => <Text key={index} style={{ color: "#666666" }}>{shortTime(time.inicio)}–{shortTime(time.fim)}</Text>)}
          </Card>
        ) : schedule && !schedule.ocupados?.length ? <Text style={{ color: "#3679a6" }}>Sem reservas para este laboratório nessa data.</Text> : null}
      </Accordion>

      <Accordion
        step="3"
        title="Selecionar equipamentos"
        summary={selectedEquipmentCount ? `${selectedEquipmentCount} selecionado(s)` : "Opcional"}
        expanded={openSection === "equipment"}
        onPress={() => toggleSection("equipment")}
      >
        <Text style={{ color: "#666666", lineHeight: 19 }}>Informe a quantidade desejada. Deixe zero para não incluir o item.</Text>
        {equipment.map((item) => (
          <Card key={item.IdEquip}>
            <Text style={{ color: "#333333", fontWeight: "700" }}>{item.NomeEquip}</Text>
            <Text style={{ color: "#666666" }}>Disponível no estoque: {item.Quantidade ?? 0}</Text>
            <Field
              label="Quantidade"
              value={quantities[String(item.IdEquip)] ?? "0"}
              onChangeText={(value) => setEquipmentQuantity(item.IdEquip, value, item.Quantidade)}
              placeholder="0"
              keyboardType="number-pad"
            />
          </Card>
        ))}
        {!loading && equipment.length === 0 ? <Text style={{ color: "#666666" }}>Nenhum equipamento cadastrado.</Text> : null}
      </Accordion>

      <Button title={busy ? "Enviando reserva..." : "Confirmar reserva"} onPress={submit} disabled={busy || loading || !labId} />
    </ScreenLayout>
  );
}

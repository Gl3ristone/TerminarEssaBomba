import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "../api/client";
import { Button, Card, Field, LoadingLabel, Message, ScreenLayout, SectionTitle } from "../components/ui";

function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

export default function NewLaboratoryReservationScreen({ params = {}, navigateTab, onBack }) {
  const [laboratories, setLaboratories] = useState([]);
  const [labId, setLabId] = useState(params.IdLab ? String(params.IdLab) : "");
  const [date, setDate] = useState(today());
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("09:00");
  const [people, setPeople] = useState("1");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.laboratories().then(setLaboratories).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);

  async function submit() {
    setError("");
    setBusy(true);
    try {
      await api.reserveLaboratory({
        IdLab: Number(labId),
        DataReserva: date,
        HoraEntrada: start,
        HoraSaida: end,
        QuantidadePessoas: Number(people),
      });
      navigateTab("Reservas");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <ScreenLayout title="Reservar laboratório" showTabs={false} onBack={onBack}>
      <Text style={{ color: "#71808a", lineHeight: 21 }}>Escolha o laboratório e informe a data no formato AAAA-MM-DD.</Text>
      {loading ? <LoadingLabel /> : null}
      <SectionTitle>Laboratório</SectionTitle>
      {laboratories.map((lab) => (
        <Pressable key={lab.IdLab} onPress={() => setLabId(String(lab.IdLab))}>
          <Card style={String(lab.IdLab) === labId ? { borderColor: "#3679a6", backgroundColor: "#f2f6f8" } : null}>
            <Text style={{ color: "#333333", fontWeight: "600" }}>{lab.NomeLab}{String(lab.IdLab) === labId ? "  ✓" : ""}</Text>
            <Text style={{ color: "#71808a" }}>{String(lab.HoraEntrada || "").slice(0, 5)}–{String(lab.HoraSaida || "").slice(0, 5)}</Text>
          </Card>
        </Pressable>
      ))}
      <Field label="Data" value={date} onChangeText={setDate} placeholder="2026-11-30" />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Horário inicial" value={start} onChangeText={setStart} placeholder="08:00" /></View>
        <View style={{ flex: 1 }}><Field label="Horário final" value={end} onChangeText={setEnd} placeholder="09:00" /></View>
      </View>
      <Field label="Quantidade de pessoas" value={people} onChangeText={setPeople} placeholder="1" keyboardType="number-pad" />
      <Message error>{error}</Message>
      <Button title={busy ? "Enviando reserva..." : "Confirmar reserva"} onPress={submit} disabled={busy || loading || !labId} />
    </ScreenLayout>
  );
}

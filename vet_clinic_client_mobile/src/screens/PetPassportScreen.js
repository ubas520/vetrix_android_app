import { useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppButton from '../components/AppButton';
import AppCard from '../components/AppCard';
import EmptyState from '../components/EmptyState';
import PetAvatar from '../components/PetAvatar';
import PetQRCode from '../components/PetQRCode';
import StackHeader from '../components/StackHeader';
import StatusBadge from '../components/StatusBadge';
import { useClientData } from '../context/ClientDataContext';
import { useTheme } from '../context/ThemeContext';
import useClientRefreshControl from '../hooks/useClientRefreshControl';
import { spacing } from '../theme/spacing';
import { getPetStatusLabel, getVaccineStatus } from '../utils/careStatus';
import { formatDate } from '../utils/helpers';
import { buildPetRetrievalUrl } from '../utils/petQr';

export default function PetPassportScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { pets, vaccinationRecords } = useClientData();
  const refreshControl = useClientRefreshControl();
  const [shareError, setShareError] = useState('');
  const pet = pets.find((item) => String(item.id) === String(route.params?.petId));
  const vaccines = vaccinationRecords.filter((item) => String(item.petId) === String(pet?.id))
    .sort((a, b) => String(b.dateGiven).localeCompare(String(a.dateGiven)));
  const url = pet?.status === 'Approved' ? buildPetRetrievalUrl(pet.qrToken) : '';

  async function sharePassport() {
    setShareError('');
    try {
      const title = `${pet.name}'s Vetrix pet passport`;
      if (Platform.OS === 'web') {
        if (typeof navigator.share === 'function') await navigator.share({ title, url });
        else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          setShareError('Passport link copied.');
        } else setShareError('Select and copy the passport link below to share it.');
      } else await Share.share({ title, message: `${title}\n${url}` });
    } catch (error) {
      if (error?.name !== 'AbortError') setShareError('Unable to share. You can select and copy the link below.');
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container} refreshControl={refreshControl}>
        <StackHeader navigation={navigation} title="Pet Passport" />
        {!pet ? <EmptyState icon="pets" title="Pet not found" message="This pet passport is no longer available." /> : <>
          <AppCard style={styles.card}>
            <Text style={[styles.eyebrow, { color: colors.primaryDark }]}>VETRIX / DIGITAL PET PASSPORT</Text>
            <View style={styles.identity}>
              <PetAvatar pet={pet} size={72} />
              <View style={styles.identityCopy}>
                <Text style={[styles.name, { color: colors.ink }]}>{pet.name}</Text>
                <Text style={[styles.text, { color: colors.muted }]}>{[pet.species, pet.breed].filter(Boolean).join(' / ')}</Text>
                <StatusBadge status={pet.status} label={getPetStatusLabel(pet.status)} />
              </View>
            </View>
            <Field label="Pet ID" value={`VETRIX-${pet.id}`} />
            <Field label="Date of birth" value={pet.birthDate ? formatDate(pet.birthDate) : ''} />
            <Field label="Age" value={pet.age} />
            <Field label="Sex" value={pet.gender} />
            <Field label="Color / markings" value={pet.color} />
            <Field label="Weight" value={pet.weight} />
            <Field label="Registered" value={pet.registeredDate ? formatDate(pet.registeredDate) : ''} />
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Passport QR</Text>
            {url ? <>
              <View style={styles.qr}><PetQRCode token={pet.qrToken} petName={pet.name} small /></View>
              <Text style={[styles.text, { color: colors.muted }]}>Show this code at the clinic. Scanning opens the protected Vetrix record; authorized sign-in is required.</Text>
              <AppButton title="Share passport link" onPress={sharePassport} style={styles.share} />
              <Text selectable style={[styles.link, { color: colors.primaryDark }]}>{url}</Text>
              {shareError ? <Text accessibilityLiveRegion="polite" style={[styles.text, { color: colors.muted }]}>{shareError}</Text> : null}
            </> : <Text style={[styles.text, { color: colors.muted }]}>{pet.status === 'Approved' ? 'This pet has no active QR code. Contact the clinic to activate one.' : 'Your passport QR becomes available after clinic approval.'}</Text>}
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Care information</Text>
            <Field label="Allergies" value={pet.allergies || 'None reported'} />
            <Field label="Emergency notes" value={pet.criticalNotes || 'None recorded'} />
            <Field label="Behavior and care" value={pet.notes || 'None recorded'} />
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Vaccination history</Text>
            {vaccines.length ? vaccines.map((vaccine) => <View key={vaccine.id} style={[styles.vaccine, { borderTopColor: colors.line }]}>
              <Text style={[styles.heading, { color: colors.ink }]}>{vaccine.vaccineName}</Text>
              <StatusBadge status={getVaccineStatus(vaccine.nextDueDate)} />
              <Field label="Given" value={vaccine.dateGiven ? formatDate(vaccine.dateGiven) : ''} />
              <Field label="Next due" value={vaccine.nextDueDate ? formatDate(vaccine.nextDueDate) : ''} />
              <Field label="Veterinarian" value={vaccine.vetName} />
            </View>) : <Text style={[styles.text, { color: colors.muted }]}>No clinic-added vaccination records yet.</Text>}
          </AppCard>
          <Text style={[styles.text, { color: colors.muted }]}>This digital passport summarizes your Vetrix records. It is not an official travel or health certificate. Pull down to refresh clinic updates.</Text>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value }) {
  const { colors } = useTheme();
  return <View style={styles.field}>
    <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
    <Text style={[styles.value, { color: colors.ink }]}>{value || 'Not recorded'}</Text>
  </View>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl },
  card: { marginBottom: spacing.md },
  eyebrow: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 1, marginBottom: spacing.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  identityCopy: { flex: 1, gap: spacing.xs },
  name: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold' },
  heading: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold', marginBottom: spacing.sm },
  text: { fontSize: 13, lineHeight: 20 },
  field: { marginTop: spacing.sm },
  label: { fontSize: 12, fontFamily: 'Manrope_700Bold' },
  value: { fontSize: 14, lineHeight: 21, fontFamily: 'Manrope_700Bold' },
  qr: { alignItems: 'center', marginVertical: spacing.sm },
  share: { marginTop: spacing.md },
  link: { fontSize: 12, lineHeight: 18, marginVertical: spacing.sm },
  vaccine: { borderTopWidth: 1, paddingVertical: spacing.md },
});

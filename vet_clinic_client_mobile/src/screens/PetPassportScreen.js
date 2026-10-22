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
  const { pets, profile, medicalRecords, vaccinationRecords } = useClientData();
  const refreshControl = useClientRefreshControl();
  const [shareError, setShareError] = useState('');
  const [showAllRecords, setShowAllRecords] = useState(false);
  const pet = pets.find((item) => String(item.id) === String(route.params?.petId));
  const vaccines = vaccinationRecords.filter((item) => String(item.petId) === String(pet?.id))
    .sort((a, b) => String(b.dateGiven).localeCompare(String(a.dateGiven)));
  const url = pet?.status === 'Approved' ? buildPetRetrievalUrl(pet.qrToken) : '';
  const records = medicalRecords.filter((item) => String(item.petId) === String(pet?.id))
    .sort((a, b) => String(b.recordDate).localeCompare(String(a.recordDate)));
  const owner = profile && String(profile.id) === String(pet?.ownerId) ? profile : null;
  const visibleRecords = showAllRecords ? records : records.slice(0, 3);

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
            <View style={[styles.idStrip, { backgroundColor: colors.primarySoft }]}>
              <Text selectable style={[styles.value, { color: colors.primaryDark }]}>Pet ID · VETRIX-{pet.id}</Text>
            </View>
            <View style={styles.grid}>
              <Field compact label="Species" value={pet.species} />
              <Field compact label="Breed" value={pet.breed} />
              <Field compact label="Date of birth" value={pet.birthDate ? formatDate(pet.birthDate) : ''} />
              <Field compact label="Age" value={pet.age} />
              <Field compact label="Sex" value={pet.gender} />
              <Field compact label="Recorded weight" value={pet.weight} />
              <Field compact label="Color / markings" value={pet.color} />
              <Field compact label="Registered" value={pet.registeredDate ? formatDate(pet.registeredDate) : ''} />
            </View>
            {pet.verificationNotes ? <Field label="Clinic verification note" value={pet.verificationNotes} /> : null}
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Health overview</Text>
            <View style={styles.grid}>
              <Field compact label="Medical records" value={String(records.length)} />
              <Field compact label="Vaccine entries" value={String(vaccines.length)} />
            </View>
            <Field label="Latest recorded visit" value={records[0]?.recordDate ? formatDate(records[0].recordDate) : 'No dated visit recorded'} />
            {records[0]?.vetName ? <Field label="Attending veterinarian" value={records[0].vetName} /> : null}
            <Text style={[styles.hint, { color: colors.muted }]}>Based on saved clinic records. Vaccine entries are historical doses, not a measure of current protection.</Text>
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Care information</Text>
            <View style={[styles.careNote, { backgroundColor: colors.cream }]}>
              <Field label="Allergies" value={pet.allergies || 'Not recorded — confirm with the clinic'} />
              <Field label="Emergency notes" value={pet.criticalNotes || 'No emergency information recorded'} />
            </View>
            <Field label="Behavior and daily care" value={pet.notes || 'No care instructions recorded'} />
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Owner contact</Text>
            <Field label="Registered owner" value={owner?.name} />
            <Field label="Contact number" value={owner?.phone} />
            <Field label="Email" value={owner?.email} />
            <Text style={[styles.hint, { color: colors.muted }]}>Keep your contact details current in your account profile. Sharing the passport sends only the protected record link.</Text>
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
            <Text style={[styles.heading, { color: colors.ink }]}>Vaccination history</Text>
            <Text style={[styles.text, { color: colors.muted }]}>Newest doses first. Due-date labels apply to each recorded dose; ask the clinic to confirm the current schedule.</Text>
            {vaccines.length ? vaccines.map((vaccine) => <View key={vaccine.id} style={[styles.vaccine, { borderTopColor: colors.line }]}>
              <Text style={[styles.heading, { color: colors.ink }]}>{vaccine.vaccineName}</Text>
              <StatusBadge status={getVaccineStatus(vaccine.nextDueDate)} />
              <Field label="Given" value={vaccine.dateGiven ? formatDate(vaccine.dateGiven) : ''} />
              <Field label="Next due" value={vaccine.nextDueDate ? formatDate(vaccine.nextDueDate) : ''} />
              <Field label="Veterinarian" value={vaccine.vetName} />
            </View>) : <Text style={[styles.text, { color: colors.muted }]}>No clinic-added vaccination records yet.</Text>}
          </AppCard>
          <AppCard style={styles.card}>
            <Text style={[styles.heading, { color: colors.ink }]}>Medical history</Text>
            {visibleRecords.length ? visibleRecords.map((record) => <View key={record.id} style={[styles.vaccine, { borderTopColor: colors.line }]}>
              <Text style={[styles.heading, { color: colors.ink }]}>{record.recordDate ? formatDate(record.recordDate) : 'Visit date not recorded'}</Text>
              <Field label="Veterinarian" value={record.vetName} />
              <Field label="Reason for visit / symptoms" value={record.consultation} />
              <Field label="Diagnosis" value={record.diagnosis} />
              <Field label="Treatment" value={record.treatment} />
              <Field label="Prescription" value={record.prescription} />
              <Field label="Clinic notes" value={record.vetRemarks} />
            </View>) : <Text style={[styles.text, { color: colors.muted }]}>No clinic-added medical records yet.</Text>}
            {records.length > 3 ? <AppButton variant="outline" title={showAllRecords ? 'Show recent visits' : `View all ${records.length} visits`} onPress={() => setShowAllRecords(!showAllRecords)} /> : null}
            {records.length ? <Text style={[styles.hint, { color: colors.muted }]}>Treatments and prescriptions describe past visits. They are not instructions to restart medication.</Text> : null}
          </AppCard>
          <Text style={[styles.text, { color: colors.muted }]}>This digital passport summarizes your Vetrix records. It is not an official travel or health certificate. Pull down to refresh clinic updates.</Text>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, compact = false }) {
  const { colors } = useTheme();
  return <View style={[styles.field, compact && styles.compactField, compact && { backgroundColor: colors.surfaceAlt }]}>
    <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
    <Text selectable style={[styles.value, { color: colors.ink }]}>{value || 'Not recorded'}</Text>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  compactField: { flexBasis: '45%', flexGrow: 1, minWidth: 100, padding: spacing.sm, borderRadius: spacing.radiusSm },
  idStrip: { padding: spacing.sm, borderRadius: spacing.radiusSm, marginBottom: spacing.xs },
  careNote: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, borderRadius: spacing.radiusSm },
  hint: { fontSize: 12, lineHeight: 18, marginTop: spacing.md },
  label: { fontSize: 12, fontFamily: 'Manrope_700Bold' },
  value: { fontSize: 14, lineHeight: 21, fontFamily: 'Manrope_700Bold' },
  qr: { alignItems: 'center', marginVertical: spacing.sm },
  share: { marginTop: spacing.md },
  link: { fontSize: 12, lineHeight: 18, marginVertical: spacing.sm },
  vaccine: { borderTopWidth: 1, paddingVertical: spacing.md },
});

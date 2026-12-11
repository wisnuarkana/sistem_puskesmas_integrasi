import { useState } from 'react';
import { Layout } from './components/Layout';
import { PatientModal } from './components/PatientModal';
import { PuskesmasProvider } from './context/PuskesmasContext';
import { DashboardAntrean } from './pages/DashboardAntrean';
import { DataPasien } from './pages/DataPasien';
import { PemeriksaanResep } from './pages/PemeriksaanResep';
import { PendaftaranKunjungan } from './pages/PendaftaranKunjungan';
import { PageId, Patient } from './types/puskesmas';

function PuskesmasWorkspace() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');

  // Shared modal & cross-page handoff state
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [preselectedPatientId, setPreselectedPatientId] = useState<string | null>(null);
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);

  const handleOpenNewPatient = () => {
    setEditingPatient(null);
    setPatientModalOpen(true);
  };

  const handleOpenEditPatient = (patient: Patient) => {
    setEditingPatient(patient);
    setPatientModalOpen(true);
  };

  const handlePatientSaved = (savedPatient: Patient) => {
    // If user created a patient while on Pendaftaran Kunjungan, preselect them immediately
    if (activePage === 'pendaftaran' && !editingPatient) {
      setPreselectedPatientId(savedPatient.id);
    }
  };

  const handleRegisterForPatient = (patientId: string) => {
    setPreselectedPatientId(patientId);
    setActivePage('pendaftaran');
  };

  const handleStartExam = (visitId: string) => {
    setSelectedVisitId(visitId);
    setActivePage('pemeriksaan');
  };

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      onOpenNewPatient={handleOpenNewPatient}
    >
      {activePage === 'dashboard' && (
        <DashboardAntrean
          onStartExam={handleStartExam}
          onGoToRegister={() => setActivePage('pendaftaran')}
        />
      )}

      {activePage === 'pasien' && (
        <DataPasien
          onOpenAddModal={handleOpenNewPatient}
          onOpenEditModal={handleOpenEditPatient}
          onRegisterForPatient={handleRegisterForPatient}
        />
      )}

      {activePage === 'pendaftaran' && (
        <PendaftaranKunjungan
          preselectedPatientId={preselectedPatientId}
          onClearPreselectedPatient={() => setPreselectedPatientId(null)}
          onOpenNewPatientModal={handleOpenNewPatient}
          onOpenExam={handleStartExam}
        />
      )}

      {activePage === 'pemeriksaan' && (
        <PemeriksaanResep
          selectedVisitId={selectedVisitId}
          onSelectVisit={setSelectedVisitId}
          onGoToRegister={() => setActivePage('pendaftaran')}
        />
      )}

      <PatientModal
        open={patientModalOpen}
        editingPatient={editingPatient}
        onClose={() => {
          setPatientModalOpen(false);
          setEditingPatient(null);
        }}
        onSaved={handlePatientSaved}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <PuskesmasProvider>
      <PuskesmasWorkspace />
    </PuskesmasProvider>
  );
}

import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser } from './helpers.js';
import { signup } from '../src/services/authService.js';
import { config } from '../src/config.js';
import { todayIn } from '../src/utils/dates.js';

let count = 0;
async function newDoctor() {
  count += 1;
  const { token, user } = await signup({ name: `Dr Rao ${count}`, email: `dr${count}@test.com`, password: 'Password123' }, 'doctor');
  return { user, auth: `Bearer ${token}` };
}
const share = (patient, email) => request(app).post('/api/sharing').set('Authorization', patient.auth).send({ email });
const get = (auth, url) => request(app).get(url).set('Authorization', auth);
const addReading = (patient, body) => request(app).post('/api/readings').set('Authorization', patient.auth).send(body);

describe('Doctor role', () => {
  it('lets a patient share with a doctor, who then sees them in the list', async () => {
    const today = todayIn(config.timezone);
    const patient = await newUser({ name: 'Asha' });
    const doctor = await newDoctor();
    await addReading(patient, { date: today, slot: 'morning_fasting', value: 110 });

    expect((await share(patient, doctor.user.email.toUpperCase())).status).toBe(201);

    const list = await get(doctor.auth, '/api/doctor/patients');
    expect(list.body.patients).toEqual([
      { id: patient.user.id, name: 'Asha', email: patient.user.email, todayCount: 1, lastReadingDate: today },
    ]);
    const mine = await get(patient.auth, '/api/sharing');
    expect(mine.body.doctors).toEqual([{ id: doctor.user.id, name: doctor.user.name, email: doctor.user.email }]);
  });

  it("shows an assigned patient's reports and trend", async () => {
    const patient = await newUser();
    const doctor = await newDoctor();
    await addReading(patient, { date: '2026-10-15', slot: 'after_lunch', value: 140 });
    await share(patient, doctor.user.email);

    const base = `/api/doctor/patients/${patient.user.id}/reports`;
    const reports = await get(doctor.auth, `${base}?date=2026-10-15`);
    expect(reports.body.daily.stats).toEqual({ count: 1, highest: 140, lowest: 140, average: 140 });
    const trend = await get(doctor.auth, `${base}/trend?date=2026-10-15&days=7`);
    expect(trend.body.points).toHaveLength(7);
  });

  it('hides patients who did not share (404, not 403)', async () => {
    const patient = await newUser();
    const doctor = await newDoctor();
    const res = await get(doctor.auth, `/api/doctor/patients/${patient.user.id}/reports`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Patient not found.');
  });

  it('removes access when the patient stops sharing', async () => {
    const patient = await newUser();
    const doctor = await newDoctor();
    await share(patient, doctor.user.email);

    const stop = await request(app).delete(`/api/sharing/${doctor.user.id}`).set('Authorization', patient.auth);
    expect(stop.status).toBe(204);
    expect((await get(doctor.auth, `/api/doctor/patients/${patient.user.id}/reports`)).status).toBe(404);
    expect((await get(doctor.auth, '/api/doctor/patients')).body.patients).toEqual([]);
  });

  it('keeps the roles apart', async () => {
    const patient = await newUser();
    const doctor = await newDoctor();
    expect((await get(patient.auth, '/api/doctor/patients')).status).toBe(403);
    expect((await request(app).post('/api/readings').set('Authorization', doctor.auth)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 140 })).status).toBe(403);
  });

  it('only shares with real doctor accounts', async () => {
    const patient = await newUser();
    const otherPatient = await newUser();
    const res = await share(patient, otherPatient.user.email);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('No doctor account found with this email.');
  });

  it('never lets anyone sign up as a doctor', async () => {
    const res = await request(app).post('/api/auth/signup')
      .send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'Password123', role: 'doctor' });
    expect(res.body.user.role).toBe('patient');
  });
});

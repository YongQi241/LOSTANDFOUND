-- Development catalogue only. No user PII or authentication bypass.
INSERT INTO app.universities(university_id,code,name)
VALUES('10000000-0000-4000-8000-000000000001','HCMUS','University of Science, VNU-HCM')
ON CONFLICT(code) DO NOTHING;
INSERT INTO app.university_domains(domain,university_id)
SELECT d.domain,u.university_id FROM app.universities u
CROSS JOIN (VALUES('student.hcmus.edu.vn'),('clc.fitus.edu.vn')) AS d(domain)
WHERE u.code='HCMUS' ON CONFLICT(domain) DO NOTHING;
INSERT INTO app.campuses(campus_id,university_id,name,address)
SELECT '10000000-0000-4000-8000-000000000002',university_id,'Development campus','Synthetic development address'
FROM app.universities WHERE code='HCMUS' ON CONFLICT DO NOTHING;
INSERT INTO app.categories(category_id,name) VALUES
('10000000-0000-4000-8000-000000000003','Wallet'),
('10000000-0000-4000-8000-000000000004','Student card'),
('10000000-0000-4000-8000-000000000005','Electronics'),
('10000000-0000-4000-8000-000000000006','Keys'),
('10000000-0000-4000-8000-000000000007','Other') ON CONFLICT DO NOTHING;

import { BundleGroup, CodeFamily } from '@/lib/detection';

/**
 * Load bundle rules from configurable rules file
 */
export function loadBundleRules(): BundleGroup[] {
  // Load from /data/rules/unbundling.json
  // For now, return sample rules
  return [
    {
      id: 'surgery-bundle',
      name: 'Surgical Services',
      codes: ['99213', '99214', '99215', '20610', '20611'],
      description: 'Common EvaluationManagement + Procedure bundling',
      rationale: 'E/M codes often include routine pre-operative exams and should not be separately billed',
    },
    {
      id: 'imaging-bundle',
      name: 'Imaging Services',
      codes: ['70450', '70460', '70470', '75571', '75572'],
      description: 'CT and MRI services commonly bundled with protocols',
      rationale: 'Multiple imaging codes for same body part/protocol should be reviewed',
    },
    {
      id: 'lab-bundle',
      name: 'Laboratory Services',
      codes: ['80053', '80056', '80061', '36415', '36416'],
      description: 'Common lab panel bundlings',
      rationale: 'Panel codes often include individual tests that should not be separately charged',
    },
  ];
}

/**
 * Load family rules from configurable rules file
 */
export function loadFamilyRules(): CodeFamily[] {
  // Load from /data/rules/families.json
  // For now, return sample rules
  return [
    {
      id: 'evaluation-mgmt-family',
      name: 'Evaluation & Management',
      orderedCodes: ['99211', '99212', '99213', '99214', '99215'],
      notes: 'Office visit codes ordered by complexity (99211 = minimal, 99215 = high)',
    },
    {
      id: 'knee-arthroscopy-family',
      name: 'Knee Arthroscopy Procedures',
      orderedCodes: ['29881', '29882', '29883', '29884', '29885', '29886'],
      notes: 'Ordered by procedure complexity/components',
    },
    {
      id: 'cataract-surgery-family',
      name: 'Cataract Surgery',
      orderedCodes: ['66982', '66983', '66984'],
      notes: 'Ordered by IOL type and complexity',
    },
  ];
}

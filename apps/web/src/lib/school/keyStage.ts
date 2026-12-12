export type KeyStage = 'KS1' | 'KS2' | 'KS3' | 'KS4';

export function getKeyStage(gradeCode: string): {
  keyStage: KeyStage;
  label: string;
  allowedGrades: string;
  minGrade: number;
  maxGrade: number;
} {
  const match = gradeCode.match(/\d+/);
  const level = match ? parseInt(match[0], 10) : 1;

  if (level <= 3) {
    return {
      keyStage: 'KS1',
      label: 'Key Stage 1 (Lower Primary)',
      allowedGrades: 'Grades 1, 2, and 3',
      minGrade: 1,
      maxGrade: 3,
    };
  } else if (level <= 6) {
    return {
      keyStage: 'KS2',
      label: 'Key Stage 2 (Upper Primary)',
      allowedGrades: 'Grades 4, 5, and 6',
      minGrade: 4,
      maxGrade: 6,
    };
  } else if (level <= 9) {
    return {
      keyStage: 'KS3',
      label: 'Key Stage 3 (Junior Secondary)',
      allowedGrades: 'Grades 7, 8, and 9',
      minGrade: 7,
      maxGrade: 9,
    };
  } else {
    return {
      keyStage: 'KS4',
      label: 'Key Stage 4 (Senior Secondary)',
      allowedGrades: 'Grades 10, 11, and 12',
      minGrade: 10,
      maxGrade: 12,
    };
  }
}

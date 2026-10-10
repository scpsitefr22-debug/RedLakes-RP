import {
  checkAssignment,
  checkReorder,
  gradesUnder,
  leaderRole,
  outranks,
  type RankedGrade,
} from './leadership-rules';

const grade = (
  id: string,
  sortOrder: number,
  clearanceLevel = 2,
  branch = 'police',
): RankedGrade => ({
  id,
  branch,
  sortOrder,
  clearanceLevel,
});

const chief = grade('chief', 1, 3);
const lieutenant = grade('lieutenant', 2, 3);
const officer = grade('officer', 5, 2);
const deputy = grade('deputy', 3, 2);

describe('leaderRole', () => {
  const faction = { chefId: 'u-chef', deputyIds: ['u-adj'] };
  it('recognises admin, chief, deputy and others', () => {
    expect(leaderRole(faction, { id: 'x', role: 'ADMIN' })).toBe('ADMIN');
    expect(leaderRole(faction, { id: 'u-chef', role: 'PLAYER' })).toBe('CHEF');
    expect(leaderRole(faction, { id: 'u-adj', role: 'PLAYER' })).toBe(
      'ADJOINT',
    );
    expect(leaderRole(faction, { id: 'other', role: 'STAFF' })).toBeNull();
  });
});

describe('outranks', () => {
  it('uses the hierarchy order inside a branch', () => {
    expect(outranks(chief, lieutenant)).toBe(true);
    expect(outranks(lieutenant, chief)).toBe(false);
    expect(outranks(chief, chief)).toBe(false);
  });
  it('uses clearance across branches', () => {
    const scientist = grade('sci', 1, 4, 'scientifique');
    const guard = grade('guard', 9, 2, 'securite');
    expect(outranks(scientist, guard)).toBe(true);
    expect(outranks(guard, scientist)).toBe(false);
    expect(outranks(grade('a', 1, 3, 'x'), grade('b', 1, 3, 'y'))).toBe(false);
  });
});

describe('gradesUnder', () => {
  const all = [chief, lieutenant, deputy, officer];
  it('gives everything to the admin and nothing to a leader without grade', () => {
    expect(gradesUnder('ADMIN', null, all)).toHaveLength(4);
    expect(gradesUnder('CHEF', null, all)).toHaveLength(0);
  });
  it('keeps only the grades strictly below the leader', () => {
    expect(gradesUnder('ADJOINT', lieutenant, all).map((g) => g.id)).toEqual([
      'deputy',
      'officer',
    ]);
  });
});

describe('checkReorder', () => {
  it('accepts swapping slots among moved grades', () => {
    expect(
      checkReorder([
        { id: 'deputy', branch: 'police', from: 3, to: 5 },
        { id: 'officer', branch: 'police', from: 5, to: 3 },
      ]),
    ).toBeNull();
  });
  it('refuses taking a slot that belonged to another grade', () => {
    expect(
      checkReorder([{ id: 'officer', branch: 'police', from: 5, to: 1 }]),
    ).not.toBeNull();
  });
});

describe('checkAssignment', () => {
  const base = {
    role: 'ADJOINT' as const,
    leaderGrade: lieutenant,
    memberIsSelf: false,
    memberIsChef: false,
    memberGrade: officer,
    targetGrade: deputy,
  };
  it('lets a leader promote below their own grade', () => {
    expect(checkAssignment(base)).toBeNull();
  });
  it('refuses promoting to the leader grade or above', () => {
    expect(
      checkAssignment({ ...base, targetGrade: lieutenant }),
    ).not.toBeNull();
    expect(checkAssignment({ ...base, targetGrade: chief })).not.toBeNull();
  });
  it('refuses touching an equal or higher member, oneself, or the chief', () => {
    expect(
      checkAssignment({ ...base, memberGrade: lieutenant }),
    ).not.toBeNull();
    expect(checkAssignment({ ...base, memberIsSelf: true })).not.toBeNull();
    expect(checkAssignment({ ...base, memberIsChef: true })).not.toBeNull();
  });
  it('requires the leader to hold a grade, except for the admin', () => {
    expect(checkAssignment({ ...base, leaderGrade: null })).not.toBeNull();
    expect(
      checkAssignment({
        ...base,
        role: 'ADMIN',
        leaderGrade: null,
        targetGrade: chief,
      }),
    ).toBeNull();
  });
});

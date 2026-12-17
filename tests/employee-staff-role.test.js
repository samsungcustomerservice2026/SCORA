import { describe, expect, it } from 'vitest';
import { staffRoleRequiresEngineerCode } from '../src/lib/consultants/constants.js';
import { employeeNeedsCodeLink } from '../src/services/employeeAuthService.js';
import { DICTIONARIES, translate } from '../src/lib/i18n/dictionaries.js';

describe('staff role and engineer code', () => {
  it('requires an engineer code only for engineers', () => {
    expect(staffRoleRequiresEngineerCode('engineer')).toBe(true);
    expect(staffRoleRequiresEngineerCode('front_desk')).toBe(false);
  });

  it('does not force a front desk account to link an engineer code', () => {
    expect(employeeNeedsCodeLink({ uid: 'u1', staffRole: 'front_desk', engineerCode: '' })).toBe(false);
    expect(employeeNeedsCodeLink({ uid: 'u1', staffRole: 'engineer', engineerCode: '' })).toBe(true);
    expect(employeeNeedsCodeLink({ uid: 'u1', staffRole: 'engineer', engineerCode: '7788' })).toBe(false);
  });
});

describe('auth dictionaries', () => {
  it('keeps English and Arabic keys aligned', () => {
    expect(Object.keys(DICTIONARIES.ar).sort()).toEqual(Object.keys(DICTIONARIES.en).sort());
  });

  it('translates the Arabic role list', () => {
    expect(translate('en', 'auth.roleEngineer')).toBe('Engineer');
    expect(translate('en', 'auth.roleFrontDesk')).toBe('Front desk');
    expect(translate('ar', 'auth.roleEngineer')).toBe('مهندس صيانة');
    expect(translate('ar', 'auth.roleFrontDesk')).toBe('استقبال');
  });
});

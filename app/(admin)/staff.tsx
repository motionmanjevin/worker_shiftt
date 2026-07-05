import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader, ChipRow } from '@/components/ui/GlassHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassInput } from '@/components/ui/GlassInput';
import { LoadingSpinner, EmptyState } from '@/components/ui/EmptyState';
import { useAuthStore } from '@/stores/authStore';
import { staffService } from '@/services/staffService';
import { Profile, TimeOffRequest, StaffInvite } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatDate } from '@/utils/format';

type Tab = 'team' | 'invites' | 'requests';

export default function AdminStaffScreen() {
  const { user, company, isDemoMode } = useAuthStore();
  const [staff, setStaff] = useState<Profile[]>([]);
  const [invites, setInvites] = useState<StaffInvite[]>([]);
  const [requests, setRequests] = useState<TimeOffRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('team');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdInvite, setCreatedInvite] = useState<StaffInvite | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');

  const loadData = useCallback(async () => {
    if (!company) return;
    const [staffData, inviteData, requestData] = await Promise.all([
      staffService.getStaff(company.id),
      staffService.getPendingInvites(company.id),
      staffService.getTimeOffRequests(company.id),
    ]);
    setStaff(staffData);
    setInvites(inviteData);
    setRequests(requestData);
    setLoading(false);
  }, [company]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setEmployeeId('');
    setDepartment('');
    setPosition('');
    setFormError('');
  };

  const handleAddStaff = async () => {
    setFormError('');
    if (!company || !user) return;
    if (!fullName.trim() || !email.trim() || !employeeId.trim()) {
      setFormError('Name, email, and Staff ID are required.');
      return;
    }
    setSaving(true);
    try {
      const invite = await staffService.createStaffInvite(company.id, user.id, {
        full_name: fullName,
        email,
        employee_id: employeeId,
        department: department || undefined,
        position: position || undefined,
      });
      setCreatedInvite(invite);
      setShowAdd(false);
      resetForm();
      setTab('invites');
      await loadData();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not create staff invite.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequest = async (id: string, status: 'approved' | 'rejected') => {
    await staffService.updateTimeOffRequest(id, status);
    loadData();
  };

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <ScreenContainer onRefresh={loadData}>
      <GlassHeader
        title="Team"
        rightAction={
          <Pressable
            onPress={() => {
              setShowAdd(!showAdd);
              setCreatedInvite(null);
            }}
            style={styles.addButton}
            hitSlop={8}
          >
            <Ionicons name={showAdd ? 'close' : 'person-add-outline'} size={20} color={colors.grey700} />
          </Pressable>
        }
      />

      {createdInvite && (
        <View style={styles.inviteSuccess}>
          <Text style={styles.inviteSuccessTitle}>Staff invite created</Text>
          <Text style={styles.inviteSuccessText}>
            Share these with {createdInvite.full_name} so they can set their password on first
            sign-in.
          </Text>
          <View style={styles.codeRow}>
            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>Staff ID</Text>
              <Text style={styles.codeValue}>{createdInvite.employee_id}</Text>
            </View>
            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>Invite code</Text>
              <Text style={styles.codeValue}>{createdInvite.invite_code}</Text>
            </View>
          </View>
          <GlassButton title="Done" onPress={() => setCreatedInvite(null)} size="sm" variant="outline" />
        </View>
      )}

      {showAdd && (
        <View style={styles.addCard}>
          <Text style={styles.addTitle}>Onboard staff</Text>
          <Text style={styles.addHint}>
            They don’t sign up themselves. You’ll get a Staff ID + invite code to share.
            {isDemoMode ? ' (Demo mode — invite stays on this device.)' : ''}
          </Text>
          <GlassInput label="Full name" placeholder="James Wilson" value={fullName} onChangeText={setFullName} />
          <GlassInput
            label="Email"
            placeholder="james@company.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <GlassInput
            label="Staff ID"
            placeholder="EMP-101"
            value={employeeId}
            onChangeText={setEmployeeId}
            autoCapitalize="characters"
          />
          <GlassInput
            label="Department"
            placeholder="Emergency"
            value={department}
            onChangeText={setDepartment}
          />
          <GlassInput
            label="Position"
            placeholder="Registered Nurse"
            value={position}
            onChangeText={setPosition}
          />
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <GlassButton
            title="Create invite"
            onPress={handleAddStaff}
            loading={saving}
            fullWidth
            variant="dark"
          />
        </View>
      )}

      <View style={styles.chipWrap}>
        <ChipRow<Tab>
          options={[
            { value: 'team', label: `Active · ${staff.length}` },
            { value: 'invites', label: `Invites · ${invites.length}` },
            {
              value: 'requests',
              label: pendingCount > 0 ? `Requests · ${pendingCount}` : 'Requests',
            },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'team' &&
        (staff.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title="No active staff yet"
            description="Tap + to onboard someone with a Staff ID and invite code."
          />
        ) : (
          staff.map((member) => (
            <View key={member.id} style={styles.memberCard}>
              <Avatar name={member.full_name} size={52} />
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.full_name}</Text>
                <Text style={styles.memberRole} numberOfLines={1}>
                  {[member.position, member.department, member.employee_id]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <Badge
                label={member.role === 'admin' ? 'Admin' : 'Staff'}
                variant={member.role === 'admin' ? 'info' : 'success'}
                dot
              />
            </View>
          ))
        ))}

      {tab === 'invites' &&
        (invites.length === 0 ? (
          <EmptyState
            icon="mail-outline"
            title="No pending invites"
            description="New staff invites appear here until they complete first sign-in."
          />
        ) : (
          invites.map((invite) => (
            <View key={invite.id} style={styles.inviteCard}>
              <View style={styles.inviteHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{invite.full_name}</Text>
                  <Text style={styles.memberRole}>
                    {[invite.position, invite.department, invite.employee_id]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <Text style={styles.inviteEmail}>{invite.email}</Text>
                </View>
                <Badge label="Pending" variant="warning" />
              </View>
              <View style={styles.codeRow}>
                <View style={styles.codeBox}>
                  <Text style={styles.codeLabel}>Staff ID</Text>
                  <Text style={styles.codeValue}>{invite.employee_id}</Text>
                </View>
                <View style={styles.codeBox}>
                  <Text style={styles.codeLabel}>Invite code</Text>
                  <Text style={styles.codeValue}>{invite.invite_code}</Text>
                </View>
              </View>
            </View>
          ))
        ))}

      {tab === 'requests' &&
        (requests.length === 0 ? (
          <EmptyState
            icon="checkmark-done-outline"
            title="All caught up"
            description="Time off requests will appear here."
          />
        ) : (
          requests.map((req) => (
            <View key={req.id} style={styles.requestCard}>
              <View style={styles.inviteHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{req.staff?.full_name}</Text>
                  <Text style={styles.memberRole}>
                    {formatDate(req.start_date)} – {formatDate(req.end_date)}
                  </Text>
                </View>
                <Badge
                  label={req.status}
                  variant={
                    req.status === 'pending'
                      ? 'warning'
                      : req.status === 'approved'
                      ? 'success'
                      : 'error'
                  }
                />
              </View>
              {req.reason && <Text style={styles.requestReason}>{req.reason}</Text>}
              {req.status === 'pending' && (
                <View style={styles.requestActions}>
                  <GlassButton
                    title="Approve"
                    onPress={() => handleRequest(req.id, 'approved')}
                    size="sm"
                    variant="dark"
                    style={{ flex: 1 }}
                  />
                  <GlassButton
                    title="Decline"
                    onPress={() => handleRequest(req.id, 'rejected')}
                    variant="outline"
                    size="sm"
                    style={{ flex: 1 }}
                  />
                </View>
              )}
            </View>
          ))
        ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.grey200,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  chipWrap: { marginBottom: spacing.xl },
  addCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: spacing.lg,
  },
  addTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: 4,
  },
  addHint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: 14,
    lineHeight: 18,
  },
  formError: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginBottom: 10,
  },
  inviteSuccess: {
    backgroundColor: colors.primaryMuted,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: spacing.lg,
    gap: 10,
  },
  inviteSuccessTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  inviteSuccessText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  codeBox: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.sm,
    padding: 12,
  },
  codeLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  codeValue: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.text.primary,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  memberInfo: { flex: 1 },
  memberName: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  memberRole: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  inviteCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  inviteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  inviteEmail: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  requestCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: 12,
  },
  requestReason: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 10,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
});

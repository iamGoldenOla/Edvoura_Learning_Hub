'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Clock3, PlusCircle, Trash2, UserPlus, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { addChildAction, linkExistingChildAction } from '@/app/dash/parent/actions';
import { EDVOURA_AVATARS, getDefaultAvatar } from '@/lib/avatars';
import { createClient } from '@/utils/supabase/client';

type ParentChild = {
  userId: string;
  fullName: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  relationship: string;
  isPrimaryGuardian?: boolean;
  gradeLevelCode: string;
  gradeLevelName: string;
  gradeBandCode: string;
  gradeBandName: string;
  schoolName: string | null;
};

const gradeOptions = Array.from({ length: 12 }, (_, index) => {
  const level = index + 1;
  return { value: `grade_${level}`, label: `Grade ${level}` };
});

type ChildDraft = {
  fullName: string;
  email: string;
  password: string;
  avatarPath: string;
  avatarPreviewUrl?: string;
  gradeLevelCode: string;
  schoolName: string;
  academicGoalNotes: string;
  relationship: string;
  isPrimaryGuardian: boolean;
};

const createChildDraft = (isPrimaryGuardian: boolean): ChildDraft => ({
  fullName: '',
  email: '',
  password: '',
  avatarPath: EDVOURA_AVATARS[1].src,
  avatarPreviewUrl: EDVOURA_AVATARS[1].src,
  gradeLevelCode: 'grade_1',
  schoolName: '',
  academicGoalNotes: '',
  relationship: 'guardian',
  isPrimaryGuardian,
});

import { ParentNavHeader } from '@/components/dashboards/parent/ParentNavHeader';

export default function ParentChildrenManager({
  parentUserId,
  initialChildren,
  initialPendingDeletionIds = [],
}: {
  parentUserId: string;
  initialChildren: ParentChild[];
  initialPendingDeletionIds?: string[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [linkMessage, setLinkMessage] = useState('');
  const [childrenCount, setChildrenCount] = useState(1);
  const [childrenDrafts, setChildrenDrafts] = useState<ChildDraft[]>([createChildDraft(true)]);
  const [linkForm, setLinkForm] = useState({
    childEmail: '',
    relationship: 'guardian',
    isPrimaryGuardian: false,
  });
  const [pendingDeletionIds, setPendingDeletionIds] = useState<string[]>(initialPendingDeletionIds);
  const [confirmDeleteChildId, setConfirmDeleteChildId] = useState<string | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [submittingDeleteId, setSubmittingDeleteId] = useState<string | null>(null);
  const [childPhotoOverrides, setChildPhotoOverrides] = useState<Record<string, string>>({});
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [uploadingDraftIdx, setUploadingDraftIdx] = useState<number | null>(null);
  const [childCardNotice, setChildCardNotice] = useState<string>('');

  const uploadPhotoToBucket = async (file: File): Promise<{ objectPath: string; previewUrl: string }> => {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const objectPath = `child-avatars/${parentUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(objectPath, file, { upsert: true, contentType: file.type || 'image/jpeg' });
    if (uploadError) {
      throw new Error(uploadError.message);
    }
    const { data: signed } = await supabase.storage.from('avatars').createSignedUrl(objectPath, 60 * 60 * 24 * 7);
    const { data: pub } = supabase.storage.from('avatars').getPublicUrl(objectPath);
    return {
      objectPath,
      previewUrl: signed?.signedUrl || pub?.publicUrl || objectPath,
    };
  };

  const handleExistingChildPhotoUpload = async (childId: string, file: File) => {
    setChildCardNotice('');
    setUploadingPhotoId(childId);
    try {
      const { objectPath, previewUrl } = await uploadPhotoToBucket(file);
      const res = await fetch('/api/parent/children/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentUserId: childId, avatarPath: objectPath }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; avatarUrl?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not save child photo.');
      }
      setChildPhotoOverrides((prev) => ({ ...prev, [childId]: json.avatarUrl || previewUrl }));
      setChildCardNotice('Child profile photo updated.');
      router.refresh();
    } catch (err) {
      setChildCardNotice(err instanceof Error ? err.message : 'Unable to upload child photo right now.');
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const handleDraftPhotoUpload = async (draftIdx: number, file: File) => {
    setStatusMessage('');
    setUploadingDraftIdx(draftIdx);
    try {
      const { objectPath, previewUrl } = await uploadPhotoToBucket(file);
      setChildrenDrafts((previous) =>
        previous.map((entry, idx) =>
          idx === draftIdx ? { ...entry, avatarPath: objectPath, avatarPreviewUrl: previewUrl } : entry,
        ),
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploadingDraftIdx(null);
    }
  };

  const submitDeletionRequest = async (child: ParentChild) => {
    setChildCardNotice('');
    setSubmittingDeleteId(child.userId);
    try {
      const res = await fetch('/api/parent/children/delete-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentUserId: child.userId,
          reason: deleteReason.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not send removal request.');
      }
      setPendingDeletionIds((prev) => (prev.includes(child.userId) ? prev : [...prev, child.userId]));
      setConfirmDeleteChildId(null);
      setDeleteReason('');
      setChildCardNotice(
        json.message || `Removal request for ${child.fullName || 'child'} sent to Superadmin for approval.`,
      );
    } catch (err) {
      setChildCardNotice(err instanceof Error ? err.message : 'Unable to request removal right now.');
    } finally {
      setSubmittingDeleteId(null);
    }
  };

  const updateChildrenCount = (nextCount: number) => {
    const safeCount = Math.min(4, Math.max(1, nextCount));
    setChildrenCount(safeCount);
    setChildrenDrafts((previous) => {
      if (previous.length === safeCount) return previous;
      if (previous.length > safeCount) return previous.slice(0, safeCount);
      const next = [...previous];
      while (next.length < safeCount) {
        next.push(createChildDraft(next.length === 0));
      }
      return next;
    });
  };

  const submitChildrenBatch = async () => {
    setStatusMessage('');
    setIsSubmitting(true);
    try {
      const payloads = childrenDrafts
        .map((child) => ({
          fullName: child.fullName.trim(),
          email: child.email.trim() || undefined,
          password: child.password.trim() || undefined,
          avatarPath: child.avatarPath,
          gradeLevelCode: child.gradeLevelCode,
          schoolName: child.schoolName.trim() || undefined,
          academicGoalNotes: child.academicGoalNotes.trim() || undefined,
          relationship: child.relationship,
          isPrimaryGuardian: child.isPrimaryGuardian,
        }))
        .filter((child) => child.fullName.length > 0);

      if (payloads.length === 0) {
        throw new Error('Enter at least one child name before saving.');
      }

      for (const payload of payloads) {
        await addChildAction(payload);
      }

      setStatusMessage(
        payloads.length === 1 ? 'Child added successfully.' : `${payloads.length} children added successfully.`,
      );
      setChildrenCount(1);
      setChildrenDrafts([createChildDraft(true)]);
      router.refresh();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Unable to add children right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const linkExistingChild = async () => {
    setLinkMessage('');
    setIsLinking(true);
    try {
      await linkExistingChildAction({
        childEmail: linkForm.childEmail.trim(),
        relationship: linkForm.relationship,
        isPrimaryGuardian: linkForm.isPrimaryGuardian,
      });

      setLinkMessage('Existing child linked successfully.');
      setLinkForm({
        childEmail: '',
        relationship: 'guardian',
        isPrimaryGuardian: false,
      });
      router.refresh();
    } catch (error) {
      setLinkMessage(error instanceof Error ? error.message : 'Unable to link child right now.');
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1680px] space-y-10 p-6 sm:p-8 pb-24">
      <ParentNavHeader
        title="My Children"
        subtitle="Link each child profile, manage grade placement, and keep parent access accurate."
      />

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Linked Learner Profiles */}
        <div className="lg:col-span-2 border-[4px] border-dark rounded-[28px] bg-white shadow-[10px_10px_0px_#060E1C] overflow-hidden">
          <div className="p-6 border-b-[4px] border-dark bg-sky-100 flex items-center gap-3">
            <Users className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Linked Learner Profiles</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-4">
            {childCardNotice ? (
              <div className="rounded-xl border-[2.5px] border-dark bg-amber-50 px-4 py-3 text-xs font-black text-dark shadow-[3px_3px_0px_#060E1C]">
                {childCardNotice}
              </div>
            ) : null}
            {initialChildren.length > 0 ? (
              <div className="space-y-4">
                {initialChildren.map((child) => {
                  const displayName = child.fullName ?? 'Unnamed Child';
                  const isPendingRemoval = pendingDeletionIds.includes(child.userId);
                  const isConfirming = confirmDeleteChildId === child.userId;
                  const resolvedPhoto =
                    childPhotoOverrides[child.userId] ||
                    child.avatarUrl ||
                    getDefaultAvatar('student', displayName).src;

                  return (
                    <div
                      key={child.userId}
                      className="rounded-2xl border-[3px] border-dark bg-off-white p-5 shadow-[4px_4px_0px_#060E1C] space-y-4 transition-all hover:shadow-[6px_6px_0px_#060E1C]"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-[3px] border-dark bg-white shadow-[2px_2px_0px_#060E1C]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={resolvedPhoto} alt={displayName} className="h-full w-full object-cover object-top" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xl font-black text-dark truncate">{displayName}</p>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60 mt-1">
                              {child.gradeLevelName} | {child.gradeBandName} | {child.relationship}
                            </p>
                            {child.email ? (
                              <p className="text-xs font-mono font-bold text-dark/60 mt-0.5 truncate">{child.email}</p>
                            ) : null}
                            {child.schoolName ? (
                              <p className="text-sm font-bold text-dark/70 mt-1">School: {child.schoolName}</p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <label className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-white hover:bg-amber-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-dark shadow-[2px_2px_0px_#060E1C] cursor-pointer">
                            <Camera className="w-3.5 h-3.5" />
                            <span>{uploadingPhotoId === child.userId ? 'Uploading...' : 'Upload Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              disabled={uploadingPhotoId === child.userId}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleExistingChildPhotoUpload(child.userId, file);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          <span className="inline-flex items-center rounded-xl border-[2px] border-dark bg-blue-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-blue-900 shadow-[2px_2px_0px_#060E1C]">
                            {child.isPrimaryGuardian ? 'Primary Guardian' : 'Linked Guardian'}
                          </span>

                          {isPendingRemoval ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-amber-200 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-950">
                              <Clock3 className="w-3.5 h-3.5" />
                              Pending Superadmin Approval
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteChildId(isConfirming ? null : child.userId);
                                setDeleteReason('');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-rose-100 hover:bg-rose-200 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-rose-950 shadow-[2px_2px_0px_#060E1C] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Request Delete
                            </button>
                          )}
                        </div>
                      </div>

                      {isConfirming && !isPendingRemoval ? (
                        <div className="rounded-xl border-[2px] border-dark bg-rose-50 p-4 space-y-3">
                          <p className="text-xs font-black text-rose-950">
                            Request deletion / class removal for {displayName}? For child safety and record control, your Superadmin must approve before removal is finalized.
                          </p>
                          <input
                            type="text"
                            value={deleteReason}
                            onChange={(e) => setDeleteReason(e.target.value)}
                            placeholder="Reason (optional, e.g. Duplicate account / Transferred class)"
                            className="w-full rounded-lg border-2 border-dark bg-white px-3 py-2 text-xs font-bold text-dark outline-none"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={submittingDeleteId === child.userId}
                              onClick={() => void submitDeletionRequest(child)}
                              className="rounded-lg border-2 border-dark bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-black text-white cursor-pointer disabled:opacity-60"
                            >
                              {submittingDeleteId === child.userId ? 'Submitting...' : 'Submit to Superadmin for Approval'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteChildId(null)}
                              className="rounded-lg border-2 border-dark bg-white px-3.5 py-1.5 text-xs font-black text-dark cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-8 text-center text-sm font-bold text-dark/60">
                No child profiles linked yet.
              </div>
            )}
          </div>
        </div>

        {/* Add Children */}
        <div className="border-[4px] border-dark rounded-[28px] bg-white shadow-[10px_10px_0px_#060E1C] overflow-hidden">
          <div className="p-6 border-b-[4px] border-dark bg-emerald-100 flex items-center gap-3">
            <UserPlus className="h-6 w-6 text-dark" />
            <h2 className="text-2xl font-black text-dark tracking-tight">Add Children</h2>
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            <select
              value={String(childrenCount)}
              onChange={(event) => updateChildrenCount(Number.parseInt(event.target.value, 10) || 1)}
              className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-black text-dark outline-none focus:border-emerald-400 focus:ring-0 transition-all shadow-[4px_4px_0px_#060E1C]"
            >
              <option value="1">1 child</option>
              <option value="2">2 children</option>
              <option value="3">3 children</option>
              <option value="4">4 children</option>
            </select>

            {childrenDrafts.map((child, index) => (
              <div key={`child-draft-${index}`} className="rounded-2xl border-[3px] border-dark bg-off-white p-5 space-y-4 shadow-[4px_4px_0px_#060E1C]">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">Child {index + 1}</p>
                <input aria-label="Child full name" placeholder="Child full name"
                  value={child.fullName}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, fullName: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                />
                <input aria-label="Child email (optional)" placeholder="Child email (optional)"
                  value={child.email}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, email: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                />
                <input
                  type="password"
                  aria-label="Child login password (min 6 characters)"
                  placeholder="Initial child password (min 6 chars, optional)"
                  value={child.password}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, password: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-dark/60">
                      Pick Avatar or Upload Child Photo
                    </p>
                    <label className="inline-flex items-center gap-1 rounded-lg border-2 border-dark bg-white hover:bg-amber-50 px-2.5 py-1 text-[10px] font-black text-dark cursor-pointer">
                      <Camera className="w-3 h-3" />
                      <span>{uploadingDraftIdx === index ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={uploadingDraftIdx === index}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleDraftPhotoUpload(index, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {child.avatarPreviewUrl && !child.avatarPath.startsWith('/images/avatars/') ? (
                    <div className="flex items-center gap-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={child.avatarPreviewUrl} alt="Uploaded child preview" className="h-10 w-10 rounded-lg border border-dark object-cover" />
                      <span className="text-[11px] font-black text-emerald-950">Custom photo ready! (Or pick an illustrated avatar below)</span>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-6 gap-1.5">
                    {EDVOURA_AVATARS.map((av) => {
                      const active = child.avatarPath === av.src;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() =>
                            setChildrenDrafts((previous) =>
                              previous.map((entry, entryIndex) =>
                                entryIndex === index
                                  ? { ...entry, avatarPath: av.src, avatarPreviewUrl: av.src }
                                  : entry,
                              ),
                            )
                          }
                          title={av.label}
                          className={`aspect-square rounded-xl overflow-hidden border-2 ${
                            active ? 'border-dark ring-2 ring-yellow scale-105' : 'border-dark/20 opacity-80 hover:opacity-100'
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={av.src} alt={av.label} className="w-full h-full object-cover object-top" />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <select
                  value={child.gradeLevelCode}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, gradeLevelCode: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                >
                  {gradeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <select
                  value={child.relationship}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, relationship: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                >
                  <option value="mother">Mother</option>
                  <option value="father">Father</option>
                  <option value="guardian">Guardian</option>
                  <option value="sibling">Sibling</option>
                  <option value="other">Other</option>
                </select>
                <input aria-label="School name (optional)" placeholder="School name (optional)"
                  value={child.schoolName}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, schoolName: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                />
                <textarea
                  rows={2}
                  placeholder="Academic goals (optional)"
                  value={child.academicGoalNotes}
                  onChange={(event) =>
                    setChildrenDrafts((previous) =>
                      previous.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, academicGoalNotes: event.target.value } : entry,
                      ),
                    )
                  }
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-emerald-400"
                />
                <label className="flex items-center gap-3 rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark cursor-pointer transition-all hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="h-5 w-5 rounded-md border-[2px] border-dark text-emerald-500 focus:ring-emerald-500"
                    checked={child.isPrimaryGuardian}
                    onChange={(event) =>
                      setChildrenDrafts((previous) =>
                        previous.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, isPrimaryGuardian: event.target.checked }
                            : entry,
                        ),
                      )
                    }
                  />
                  Primary guardian for this child
                </label>
              </div>
            ))}

            <Button
              className="w-full bg-emerald-400 border-[3px] border-dark !text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-6 py-4 h-auto text-base"
              disabled={isSubmitting}
              onClick={submitChildrenBatch}
            >
              <PlusCircle className="mr-2 h-5 w-5" />
              {isSubmitting ? 'Saving...' : 'Save Children'}
            </Button>
            {statusMessage ? <div className="rounded-xl border-[3px] border-dark bg-blue-100 p-4 text-sm font-black !text-dark shadow-[4px_4px_0px_#060E1C]">{statusMessage}</div> : null}

            <div className="border-t-[4px] border-dark/10 pt-6 space-y-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-dark/60">
                Link Existing Student Account
              </p>
              <input aria-label="Child existing email" placeholder="Child existing email"
                value={linkForm.childEmail}
                onChange={(event) => setLinkForm((prev) => ({ ...prev, childEmail: event.target.value }))}
                className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-blue-400"
              />
              <div className="grid grid-cols-2 gap-4">
                <select
                  value={linkForm.relationship}
                  onChange={(event) => setLinkForm((prev) => ({ ...prev, relationship: event.target.value }))}
                  className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-blue-400"
                >
                  <option value="mother">Mother</option>
                  <option value="father">Father</option>
                  <option value="guardian">Guardian</option>
                  <option value="sibling">Sibling</option>
                  <option value="other">Other</option>
                </select>
                <label className="flex items-center gap-3 rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark cursor-pointer transition-all hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-[2px] border-dark text-blue-500 focus:ring-blue-500"
                    checked={linkForm.isPrimaryGuardian}
                    onChange={(event) =>
                      setLinkForm((prev) => ({ ...prev, isPrimaryGuardian: event.target.checked }))
                    }
                  />
                  Primary
                </label>
              </div>
              <Button
                className="w-full bg-white border-[3px] border-dark !text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-6 py-4 h-auto text-base"
                disabled={isLinking || !linkForm.childEmail.trim()}
                onClick={linkExistingChild}
              >
                {isLinking ? 'Linking...' : 'Link Existing Child by Email'}
              </Button>
              {linkMessage ? <div className="rounded-xl border-[3px] border-dark bg-emerald-100 p-4 text-sm font-black !text-dark shadow-[4px_4px_0px_#060E1C]">{linkMessage}</div> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

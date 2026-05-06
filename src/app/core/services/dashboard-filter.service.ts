import { Injectable, computed, signal } from '@angular/core';
import {
  LocationGroup,
  SubLocation,
  PROFILE_FIELDS,
  ProfileField,
} from '../models/location.model';
import { ProfileElement, PostTrend } from '../models/dashboard.model';

export interface AttributeFilter {
  attribute: string;
  fieldKey: ProfileField;
  status: 'yes' | 'no';
}

// Holds the cross-filter state for the locations dashboard. Lives for the
// lifetime of the route — there is no need to persist, replay or time-travel
// this state, so plain signals are enough.
@Injectable({ providedIn: 'root' })
export class DashboardFilterService {
  private readonly _groups = signal<LocationGroup[]>([]);
  private readonly _profileElementsTemplate = signal<ProfileElement[]>([]);
  private readonly _postTrends = signal<PostTrend[]>([]);

  readonly postTrendsOriginal = computed<PostTrend[]>(() => this._postTrends());

  // A filtered day's count is scaled by the share of its contributing
  // sub-locations that still pass the cross-filter — this preserves the
  // shape of the line while reflecting the active selection.
  readonly postTrendsFiltered = computed<PostTrend[]>(() => {
    const trends = this._postTrends();
    const af = this._attributeFilter();
    const code = this._selectedSubLocationCode();
    const verif = this._selectedVerificationStatus();
    const date = this._selectedPostDate();
    const group = this._selectedLocationGroup();
    if (!af && !code && !verif && !date && !group) return trends;

    // Exclude the date axis — otherwise clicking a point would collapse
    // the chart to a single visible day.
    const allowed = new Set(this._subLocationsExceptDate().map((s) => s.code));
    return trends.map((t) => {
      const matching = (t.subLocationCodes ?? []).filter((c) => allowed.has(c));
      const ratio = (t.subLocationCodes?.length ?? 0) === 0
        ? 0
        : matching.length / (t.subLocationCodes?.length ?? 1);
      return {
        ...t,
        posts: Math.round(t.posts * ratio),
        subLocationCodes: matching,
      };
    });
  });

  private readonly _subLocationsExceptDate = computed<SubLocation[]>(() => {
    const af = this._attributeFilter();
    const code = this._selectedSubLocationCode();
    const verif = this._selectedVerificationStatus();
    const group = this._selectedLocationGroup();
    return this._groups()
      .filter((g) => (verif ? g.verificationStatus === verif : true))
      .filter((g) => (group ? g.name === group : true))
      .flatMap((g) => g.subLocations.filter((sub) => this.subPassesAttrCode(sub, af, code)));
  });

  // Yes/No totals against every sub-location (ignoring the cross-filter).
  // Widgets that prefer stable bar heights + opacity dimming consume this
  // instead of `filteredProfileElements`.
  readonly profileElementsOriginal = computed<ProfileElement[]>(() => {
    const subs = this._groups().flatMap((g) => g.subLocations);
    return this._profileElementsTemplate().map((el) => ({
      ...el,
      yes: subs.filter((s) => s[el.fieldKey]).length,
      no: subs.filter((s) => !s[el.fieldKey]).length,
    }));
  });

  private readonly _attributeFilter = signal<AttributeFilter | null>(null);
  private readonly _selectedSubLocationCode = signal<string | null>(null);
  private readonly _selectedVerificationStatus = signal<string | null>(null);
  private readonly _selectedPostDate = signal<string | null>(null);
  private readonly _selectedLocationGroup = signal<string | null>(null);

  readonly attributeFilter = this._attributeFilter.asReadonly();
  readonly selectedSubLocationCode = this._selectedSubLocationCode.asReadonly();
  readonly selectedVerificationStatus = this._selectedVerificationStatus.asReadonly();
  readonly selectedPostDate = this._selectedPostDate.asReadonly();
  readonly selectedLocationGroup = this._selectedLocationGroup.asReadonly();

  readonly hasActiveFilter = computed(
    () =>
      this._attributeFilter() !== null ||
      this._selectedSubLocationCode() !== null ||
      this._selectedVerificationStatus() !== null ||
      this._selectedPostDate() !== null ||
      this._selectedLocationGroup() !== null
  );

  readonly activeFilterLabel = computed(() => {
    const parts: string[] = [];
    const af = this._attributeFilter();
    if (af) parts.push(`${af.attribute} = ${af.status.toUpperCase()}`);
    const group = this._selectedLocationGroup();
    if (group) parts.push(`Location: ${group}`);
    const code = this._selectedSubLocationCode();
    if (code) parts.push(`Store: ${code}`);
    const vs = this._selectedVerificationStatus();
    if (vs) parts.push(`Status: ${vs}`);
    const date = this._selectedPostDate();
    if (date) parts.push(`Post Date: ${date}`);
    return parts.length ? parts.join(' | ') : 'All Locations';
  });

  // Groups with their sub-locations narrowed by the active filter.
  // Empty groups are dropped from the result.
  readonly filteredGroups = computed<LocationGroup[]>(() => {
    const groups = this._groups();
    const af = this._attributeFilter();
    const code = this._selectedSubLocationCode();
    const verif = this._selectedVerificationStatus();
    const date = this._selectedPostDate();
    const group = this._selectedLocationGroup();
    const dateContributors = date
      ? new Set(this._postTrends().find((t) => t.date === date)?.subLocationCodes ?? [])
      : null;

    return groups
      .filter((g) => (verif ? g.verificationStatus === verif : true))
      .filter((g) => (group ? g.name === group : true))
      .map((g) => ({
        ...g,
        subLocations: g.subLocations.filter((sub) =>
          this.subPassesAttrCode(sub, af, code) &&
          (!dateContributors || dateContributors.has(sub.code))
        ),
      }))
      .filter((g) => g.subLocations.length > 0);
  });

  readonly filteredSubLocations = computed<SubLocation[]>(() =>
    this.filteredGroups().flatMap((g) => g.subLocations)
  );

  readonly filteredProfileElements = computed<ProfileElement[]>(() => {
    const subs = this.filteredSubLocations();
    return this._profileElementsTemplate().map((el) => ({
      ...el,
      yes: subs.filter((s) => s[el.fieldKey]).length,
      no: subs.filter((s) => !s[el.fieldKey]).length,
    }));
  });

  readonly filteredScore = computed<number>(() => {
    const subs = this.filteredSubLocations();
    if (!subs.length) return 0;
    const total = subs.reduce((sum, s) => {
      const filled = PROFILE_FIELDS.filter((f) => s[f]).length;
      return sum + (filled / PROFILE_FIELDS.length) * 100;
    }, 0);
    return Math.round(total / subs.length);
  });

  setData(
    groups: LocationGroup[],
    profileElementsTemplate: ProfileElement[],
    postTrends: PostTrend[] = []
  ) {
    this._groups.set(groups);
    this._profileElementsTemplate.set(profileElementsTemplate);
    this._postTrends.set(postTrends);
  }

  toggleAttributeFilter(filter: AttributeFilter): void {
    const cur = this._attributeFilter();
    const same =
      cur && cur.attribute === filter.attribute && cur.status === filter.status;
    this.clearAll();
    if (!same) this._attributeFilter.set(filter);
  }

  toggleSubLocation(code: string): void {
    const same = this._selectedSubLocationCode() === code;
    this.clearAll();
    if (!same) this._selectedSubLocationCode.set(code);
  }

  toggleVerification(status: string): void {
    const same = this._selectedVerificationStatus() === status;
    this.clearAll();
    if (!same) this._selectedVerificationStatus.set(status);
  }

  togglePostDate(date: string): void {
    const same = this._selectedPostDate() === date;
    this.clearAll();
    if (!same) this._selectedPostDate.set(date);
  }

  toggleLocationGroup(name: string): void {
    const same = this._selectedLocationGroup() === name;
    this.clearAll();
    if (!same) this._selectedLocationGroup.set(name);
  }

  clearAll(): void {
    this._attributeFilter.set(null);
    this._selectedSubLocationCode.set(null);
    this._selectedVerificationStatus.set(null);
    this._selectedPostDate.set(null);
    this._selectedLocationGroup.set(null);
  }

  private subPassesAttrCode(
    sub: SubLocation,
    af: AttributeFilter | null,
    code: string | null
  ): boolean {
    const attrPass = af ? sub[af.fieldKey] === (af.status === 'yes') : true;
    const codePass = code ? sub.code === code : true;
    return attrPass && codePass;
  }
}

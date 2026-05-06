import {
  ChangeDetectionStrategy, Component, ElementRef, HostListener,
  Input, Output, EventEmitter, signal, computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export interface SlicerNode {
  id: string;
  label: string;
  children?: SlicerNode[];
}

// Generic checkbox-tree slicer. Parent checkboxes reflect/control their leaf
// descendants; emits a flat array of selected leaf ids on every change.
@Component({
  selector: 'app-hierarchy-slicer',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="slicer">
      <label class="slicer-title">{{ title }}</label>
      <button type="button"
              class="trigger"
              (click)="toggleOpen($event)">
        <span class="summary">{{ summary() }}</span>
        <span class="caret">▾</span>
      </button>

      @if (open()) {
        <div class="panel" (click)="$event.stopPropagation()">
          <label class="row select-all">
            <input type="checkbox"
                   [checked]="allSelected()"
                   [indeterminate]="someSelected() && !allSelected()"
                   (change)="onSelectAll($any($event.target).checked)" />
            Select all
          </label>
          <div class="tree">
            @for (node of nodes; track node.id) {
              <ng-container *ngTemplateOutlet="treeTpl; context: { $implicit: node, depth: 0 }"></ng-container>
            }
          </div>
        </div>
      }

      <ng-template #treeTpl let-node let-depth="depth">
        <div class="row" [style.padding-left.px]="depth * 16 + 4">
          @if (node.children?.length) {
            <button type="button" class="chevron"
                    (click)="toggleExpand(node.id)">
              {{ isExpanded(node.id) ? '▾' : '▸' }}
            </button>
          } @else {
            <span class="chevron-spacer"></span>
          }
          <label class="leaf">
            <input type="checkbox"
                   [checked]="isNodeChecked(node)"
                   [indeterminate]="isNodeIndeterminate(node)"
                   (change)="onNodeToggle(node, $any($event.target).checked)" />
            {{ node.label }}
          </label>
        </div>
        @if (node.children?.length && isExpanded(node.id)) {
          @for (child of node.children; track child.id) {
            <ng-container *ngTemplateOutlet="treeTpl; context: { $implicit: child, depth: depth + 1 }"></ng-container>
          }
        }
      </ng-template>
    </div>
  `,
  styles: [`
    .slicer { position: relative; display:block; min-width: 240px; }
    .slicer-title { display:block; font-size:12px; color:#666; margin-bottom: 4px; font-weight:500; }
    .trigger {
      width: 100%;
      display:flex; align-items:center; justify-content:space-between;
      padding: 8px 12px;
      background:#fff;
      border:1px solid #e3e3e8;
      border-radius:6px;
      font-size:13px;
      color:#333;
      cursor:pointer;
      box-shadow:0 1px 2px rgba(0,0,0,.04);
    }
    .trigger:hover { border-color:#1976d2; }
    .summary { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .caret { color:#999; margin-left:8px; font-size:10px; }

    .panel {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      min-width: 280px;
      max-height: 360px;
      overflow:auto;
      background:#fff;
      border:1px solid #e3e3e8;
      border-radius:8px;
      box-shadow: 0 8px 24px rgba(0,0,0,.12);
      padding: 8px;
      z-index: 100;
    }
    .row { display:flex; align-items:center; gap:6px; padding:4px 0; font-size:13px; }
    .row.select-all { border-bottom: 1px solid #eee; padding: 6px 4px; margin-bottom: 4px; font-weight: 500; }
    .leaf { display:flex; align-items:center; gap:6px; cursor:pointer; user-select:none; }
    .leaf input { margin: 0; }
    .chevron {
      background:none; border:none; padding:0;
      width:18px; height:18px; cursor:pointer; color:#666;
    }
    .chevron-spacer { display:inline-block; width:18px; }
  `],
})
export class HierarchySlicerComponent {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) nodes: SlicerNode[] = [];
  @Input() set selectedIds(ids: ReadonlyArray<string> | Set<string>) {
    const arr = ids instanceof Set ? [...ids] : [...(ids ?? [])];
    this._selected.set(new Set(arr));
  }
  @Output() selectionChange = new EventEmitter<string[]>();

  private readonly _selected = signal<Set<string>>(new Set());
  private readonly _expanded = signal<Set<string>>(new Set());
  readonly open = signal(false);

  private readonly leafIdsByNode = computed<Map<string, string[]>>(() => {
    const map = new Map<string, string[]>();
    const collect = (node: SlicerNode): string[] => {
      if (!node.children?.length) {
        map.set(node.id, [node.id]);
        return [node.id];
      }
      const acc: string[] = [];
      for (const c of node.children) acc.push(...collect(c));
      map.set(node.id, acc);
      return acc;
    };
    for (const n of this.nodes) collect(n);
    return map;
  });

  private readonly allLeafIds = computed<string[]>(() => {
    const out: string[] = [];
    const walk = (n: SlicerNode) => {
      if (!n.children?.length) out.push(n.id);
      else n.children.forEach(walk);
    };
    this.nodes.forEach(walk);
    return out;
  });

  readonly summary = computed(() => {
    const sel = this._selected();
    if (sel.size === 0) return 'All';
    if (sel.size === this.allLeafIds().length) return 'All';
    return `${sel.size} selected`;
  });

  readonly allSelected = computed(() => {
    const all = this.allLeafIds();
    if (all.length === 0) return false;
    const sel = this._selected();
    return all.every((id) => sel.has(id));
  });

  readonly someSelected = computed(() => this._selected().size > 0);

  constructor(private hostRef: ElementRef<HTMLElement>) {}

  toggleOpen(event: MouseEvent) {
    event.stopPropagation();
    this.open.update((v) => !v);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.open()) return;
    if (!this.hostRef.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  toggleExpand(id: string) {
    this._expanded.update((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  isExpanded(id: string) { return this._expanded().has(id); }

  isNodeChecked(node: SlicerNode): boolean {
    const leaves = this.leafIdsByNode().get(node.id) ?? [];
    if (leaves.length === 0) return false;
    const sel = this._selected();
    return leaves.every((id) => sel.has(id));
  }

  isNodeIndeterminate(node: SlicerNode): boolean {
    const leaves = this.leafIdsByNode().get(node.id) ?? [];
    if (leaves.length === 0) return false;
    const sel = this._selected();
    const hits = leaves.filter((id) => sel.has(id)).length;
    return hits > 0 && hits < leaves.length;
  }

  onNodeToggle(node: SlicerNode, checked: boolean) {
    const leaves = this.leafIdsByNode().get(node.id) ?? [];
    this._selected.update((cur) => {
      const next = new Set(cur);
      for (const id of leaves) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
    this.emit();
  }

  onSelectAll(checked: boolean) {
    const all = this.allLeafIds();
    this._selected.set(new Set(checked ? all : []));
    this.emit();
  }

  private emit() {
    this.selectionChange.emit([...this._selected()]);
  }
}

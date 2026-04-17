import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { provideNativeDateAdapter } from '@angular/material/core';
import ApexCharts from 'apexcharts';
import type { ApexOptions } from 'apexcharts';
import { SlVideoModalComponent } from '../sl-video-modal/sl-video-modal.component';
import { AuthService } from '../services/auth.service';
import { TradeService } from '../services/trade.service';
import {
  SESSION_OPTIONS,
  dominantOutcome,
  type SessionId,
  type Trade,
} from '../models/trade.model';

const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

function monthKeyFromFecha(fecha: string): string {
  const [y, m] = fecha.split('-');
  if (!y || !m) {
    return '';
  }
  return `${y}-${m}`;
}

function monthLabel(key: string): string {
  const [, m] = key.split('-');
  const idx = Number(m) - 1;
  if (idx < 0 || idx > 11) {
    return key;
  }
  return MONTH_SHORT_ES[idx] ?? key;
}

function dateToIsoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatIconModule,
    MatSelectModule,
    SlVideoModalComponent
],
  providers: [provideNativeDateAdapter()],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly tradeService = inject(TradeService);
  readonly auth = inject(AuthService);

  protected readonly sessionOptions = SESSION_OPTIONS;
  protected readonly sessionPlaceholder = '\u00A0';
  protected readonly dominantOutcome = dominantOutcome;
  protected readonly slVideoSrc = '/assets/generated_video.mp4';

  private readonly monthHost = viewChild<ElementRef<HTMLDivElement>>('monthChartHost');
  private readonly sessionHost = viewChild<ElementRef<HTMLDivElement>>('sessionChartHost');

  private monthApex: ApexCharts | undefined;
  private sessionApex: ApexCharts | undefined;

  protected submitting = false;
  protected formError: string | null = null;
  protected readonly showSlVideoModal = signal(false);

  readonly form = this.fb.group(
    {
      fecha: [this.todayDate(), Validators.required],
      session: [null as SessionId | null, Validators.required],
      tipoActivo: ['', [Validators.required, Validators.pattern(/\S/)]],
      tp: [0, [Validators.required, Validators.min(0)]],
      sl: [0, [Validators.required, Validators.min(0)]],
      be: [0, [Validators.required, Validators.min(0)]],
      resultado: this.fb.nonNullable.control<'TP' | 'SL' | 'BE'>('TP'),
    },
    { validators: [DashboardComponent.atLeastOneCount] },
  );

  constructor() {
    effect(() => {
      const list = this.tradeService.trades();
      const loading = this.tradeService.loading();
      if (loading) {
        return;
      }
      queueMicrotask(() => {
        void this.syncCharts(list);
      });
    });
  }

  private static atLeastOneCount(group: AbstractControl): ValidationErrors | null {
    const g = group as FormGroup;
    const tp = Number(g.get('tp')?.value) || 0;
    const sl = Number(g.get('sl')?.value) || 0;
    const be = Number(g.get('be')?.value) || 0;
    return tp + sl + be > 0 ? null : { sinResultados: true };
  }

  private todayDate(): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  ngOnInit(): void {
    this.tradeService.startSync();
    this.setResultado('TP');
  }

  ngOnDestroy(): void {
    this.monthApex?.destroy();
    this.sessionApex?.destroy();
    this.tradeService.stopSync();
  }

  protected totalTrades(list: Trade[]): number {
    return list.length;
  }

  protected winRate(list: Trade[]): string {
    let tp = 0;
    let sl = 0;
    for (const t of list) {
      tp += t.tp;
      sl += t.sl;
    }
    const denom = tp + sl;
    if (denom === 0) {
      return '—';
    }
    return `${Math.round((tp / denom) * 100)}%`;
  }

  protected totalsLine(list: Trade[]): string {
    let tp = 0;
    let sl = 0;
    let be = 0;
    for (const t of list) {
      tp += t.tp;
      sl += t.sl;
      be += t.be;
    }
    return `${tp} / ${sl} / ${be}`;
  }

  protected bestSession(list: Trade[]): string {
    const bySession = new Map<SessionId, { tp: number; sl: number }>();
    for (const s of SESSION_OPTIONS) {
      bySession.set(s, { tp: 0, sl: 0 });
    }
    for (const t of list) {
      const cur = bySession.get(t.session);
      if (cur) {
        cur.tp += t.tp;
        cur.sl += t.sl;
      }
    }
    let best: SessionId | null = null;
    let bestRate = -1;
    let bestTpOnTie = -1;
    for (const s of SESSION_OPTIONS) {
      const { tp, sl } = bySession.get(s)!;
      const denom = tp + sl;
      if (denom === 0) {
        continue;
      }
      const rate = tp / denom;
      if (rate > bestRate || (rate === bestRate && tp > bestTpOnTie)) {
        bestRate = rate;
        best = s;
        bestTpOnTie = tp;
      }
    }
    return best ?? '—';
  }

  protected displayCount(n: number): string {
    return n > 0 ? String(n) : '—';
  }

  protected setResultado(r: 'TP' | 'SL' | 'BE'): void {
    this.form.patchValue({
      resultado: r,
      tp: r === 'TP' ? 1 : 0,
      sl: r === 'SL' ? 1 : 0,
      be: r === 'BE' ? 1 : 0,
    });
    this.formError = null;
    this.form.updateValueAndValidity();
  }

  protected selectResultado(r: 'TP' | 'SL' | 'BE'): void {
    this.setResultado(r);
  }

  protected isResultado(r: 'TP' | 'SL' | 'BE'): boolean {
    return this.form.get('resultado')?.value === r;
  }

  protected winRateHint(list: Trade[]): string {
    let tp = 0;
    let sl = 0;
    for (const t of list) {
      tp += t.tp;
      sl += t.sl;
    }
    const denom = tp + sl;
    if (denom === 0) {
      return 'Sin TP/SL aún';
    }
    const pct = (tp / denom) * 100;
    return pct >= 50 ? 'por encima del 50%' : 'por debajo del 50%';
  }

  protected async submit(): Promise<void> {
    this.formError = null;
    const v = this.form.getRawValue();
    const validationError = this.validateTradeForm(v);
    if (validationError) {
      this.form.markAllAsTouched();
      this.formError = validationError;
      return;
    }
    if (!(SESSION_OPTIONS as readonly string[]).includes(String(v.session))) {
      this.formError = 'Selecciona una sesión válida.';
      return;
    }
    this.submitting = true;
    try {
      const fechaVal = v.fecha;
      const fecha =
        fechaVal instanceof Date ? dateToIsoLocal(fechaVal) : dateToIsoLocal(this.todayDate());
      const session = v.session as SessionId;
      const tp = Number(v.tp) || 0;
      const sl = Number(v.sl) || 0;
      const be = Number(v.be) || 0;
      const shouldShowSlVideo = v.resultado === 'SL';
      if (shouldShowSlVideo) {
        this.openSlVideoModal();
      }
      await this.tradeService.addTrade({
        fecha,
        session,
        tipoActivo: String(v.tipoActivo ?? '').trim(),
        tp,
        sl,
        be,
      });
      this.setResultado('TP');
    } catch (e) {
      this.formError = e instanceof Error ? e.message : 'No se pudo guardar';
    } finally {
      this.submitting = false;
    }
  }

  protected async remove(id: string): Promise<void> {
    try {
      await this.tradeService.removeTrade(id);
    } catch (e) {
      this.formError = e instanceof Error ? e.message : 'No se pudo borrar';
    }
  }

  protected async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login');
  }

  protected outcomeClass(o: ReturnType<typeof dominantOutcome>): string {
    if (o === 'TP') {
      return 'badge-res badge-tp';
    }
    if (o === 'SL') {
      return 'badge-res badge-sl';
    }
    if (o === 'BE') {
      return 'badge-res badge-be';
    }
    return 'badge-res badge-mix';
  }

  protected sessionClass(session: SessionId): string {
    const map: Record<SessionId, string> = {
      'New York AM': 'badge-sess lnyny',
      Asia: 'badge-sess asia',
      London: 'badge-sess london',
      'New York PM': 'badge-sess ny',
    };
    return map[session];
  }

  protected openSlVideoModal(): void {
    this.zone.run(() => {
      this.showSlVideoModal.set(true);
      this.cdr.detectChanges();
    });
  }

  protected closeSlVideoModal(): void {
    this.zone.run(() => {
      this.showSlVideoModal.set(false);
      this.cdr.detectChanges();
    });
  }

  private validateTradeForm(v: ReturnType<typeof this.form.getRawValue>): string | null {
    const hasFecha = v.fecha instanceof Date || Boolean(v.fecha);
    const hasSession = (SESSION_OPTIONS as readonly string[]).includes(String(v.session));
    const hasTipoActivo = String(v.tipoActivo ?? '').trim().length > 0;
    const tp = Number(v.tp) || 0;
    const sl = Number(v.sl) || 0;
    const be = Number(v.be) || 0;
    const hasOutcome = tp + sl + be > 0;

    if (!hasFecha || !hasSession || !hasTipoActivo) {
      return 'Completa fecha, sesión y tipo de activo.';
    }
    if (!hasOutcome) {
      return 'Indica al menos un TP, SL o BE mayor que 0.';
    }
    return null;
  }

  private baseApexChart(): ApexOptions['chart'] {
    return {
      type: 'bar',
      height: 280,
      fontFamily: 'DM Sans, system-ui, sans-serif',
      foreColor: '#a1a1aa',
      toolbar: { show: false },
      background: 'transparent',
      animations: { enabled: true, speed: 550 },
      dropShadow: { enabled: false },
    };
  }

  private async syncCharts(list: Trade[]): Promise<void> {
    const monthEl = this.monthHost()?.nativeElement;
    const sessionEl = this.sessionHost()?.nativeElement;
    if (!monthEl || !sessionEl) {
      return;
    }

    const byMonth = new Map<string, { tp: number; sl: number; be: number }>();
    for (const t of list) {
      const key = monthKeyFromFecha(t.fecha);
      if (!key) {
        continue;
      }
      const cur = byMonth.get(key) ?? { tp: 0, sl: 0, be: 0 };
      cur.tp += t.tp;
      cur.sl += t.sl;
      cur.be += t.be;
      byMonth.set(key, cur);
    }
    const sortedMonths = [...byMonth.keys()].sort();
    const monthLabels = sortedMonths.map(monthLabel);
    const tpM = sortedMonths.map((k) => byMonth.get(k)!.tp);
    const slM = sortedMonths.map((k) => byMonth.get(k)!.sl);
    const beM = sortedMonths.map((k) => byMonth.get(k)!.be);

    const bySession = new Map<SessionId, { tp: number; sl: number; be: number }>();
    for (const s of SESSION_OPTIONS) {
      bySession.set(s, { tp: 0, sl: 0, be: 0 });
    }
    for (const t of list) {
      const cur = bySession.get(t.session);
      if (cur) {
        cur.tp += t.tp;
        cur.sl += t.sl;
        cur.be += t.be;
      }
    }
    const sessLabels = [...SESSION_OPTIONS];
    const tpS = sessLabels.map((s) => bySession.get(s)!.tp);
    const slS = sessLabels.map((s) => bySession.get(s)!.sl);
    const beS = sessLabels.map((s) => bySession.get(s)!.be);

    const commonAxis = {
      axisBorder: { show: false },
      axisTicks: { show: false },
    };

    const monthOpts: ApexOptions = {
      chart: this.baseApexChart(),
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '68%',
          borderRadius: 6,
          borderRadiusApplication: 'end',
          dataLabels: { position: 'top' },
        },
      },
      dataLabels: { enabled: false },
      stroke: { show: true, width: 2, colors: ['transparent'] },
      series: [
        { name: 'TP', data: monthLabels.length ? tpM : [0] },
        { name: 'SL', data: monthLabels.length ? slM : [0] },
        { name: 'BE', data: monthLabels.length ? beM : [0] },
      ],
      xaxis: {
        categories: monthLabels.length ? monthLabels : ['Sin datos'],
        ...commonAxis,
        labels: { style: { colors: '#a1a1aa' } },
      },
      yaxis: {
        labels: { style: { colors: '#a1a1aa' } },
        min: 0,
        forceNiceScale: true,
      },
      colors: ['#22c55e', '#ef4444', '#eab308'],
      legend: {
        position: 'bottom',
        fontWeight: 600,
        labels: { colors: '#d4d4d4' },
        markers: { size: 4, strokeWidth: 0 },
      },
      grid: {
        borderColor: 'rgba(82, 82, 91, 0.45)',
        strokeDashArray: 4,
        padding: { top: 0, right: 8, bottom: 0, left: 8 },
      },
      tooltip: {
        theme: 'dark',
        shared: true,
        intersect: false,
        style: { fontSize: '12px' },
      },
      fill: {
        type: 'gradient',
        gradient: {
          shade: 'dark',
          type: 'vertical',
          shadeIntensity: 0.35,
          opacityFrom: 0.95,
          opacityTo: 0.75,
          stops: [0, 90, 100],
        },
      },
    };

    const sessionOpts: ApexOptions = {
      ...monthOpts,
      series: [
        { name: 'TP', data: tpS },
        { name: 'SL', data: slS },
        { name: 'BE', data: beS },
      ],
      xaxis: {
        categories: sessLabels,
        ...commonAxis,
        labels: {
          style: { colors: '#a1a1aa' },
          rotate: -35,
          rotateAlways: sessLabels.some((s) => s.length > 10),
          maxHeight: 100,
        },
      },
      colors: ['#22c55e', '#ef4444', '#eab308'],
    };

    this.monthApex?.destroy();
    this.sessionApex?.destroy();
    this.monthApex = new ApexCharts(monthEl, monthOpts);
    this.sessionApex = new ApexCharts(sessionEl, sessionOpts);
    await Promise.all([this.monthApex.render(), this.sessionApex.render()]);
  }
}

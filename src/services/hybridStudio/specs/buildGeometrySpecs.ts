import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PALETTE,
  PAGE_MARGIN,
  PageFlow,
  createPathSpec,
  createTextSpec,
} from '../layout';
import {
  booleanGeometryPath,
  type BooleanOperation,
  type GeometryShape,
} from '../algorithms/booleanGeometry';

/**
 * Vektörel geometri → Fabric spec.
 *
 * "Eksik parçayı bul" ve tangram etkinliklerinde ana şekil, seçenek havuzu ve
 * etiketler ayrı `Path` nesneleridir; hiçbiri raster değildir.
 *
 * Doğru seçenek indeksi spec'e yazılmaz; `answerKey`'de döner.
 */

export interface GeometryTaskInput {
  operation: BooleanOperation;
  subject: GeometryShape;
  clip?: GeometryShape;
  options?: GeometryShape[];
  caption?: string;
  /** Yerel çizim kutusu (px). */
  size?: number;
}

export interface GeometrySpecResult {
  height: number;
  correctOption: number;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const buildGeometrySpecs = (
  flow: PageFlow,
  task: GeometryTaskInput
): GeometrySpecResult => {
  const size = Math.max(120, Math.min(task.size ?? 220, CONTENT_WIDTH));
  const captionHeight = task.caption ? 22 : 0;
  const optionHeight = task.options?.length ? size * 0.62 + 40 : 0;
  const totalHeight = captionHeight + size + optionHeight + 30;

  flow.ensure(totalHeight);
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - size) / 2));
  const top = flow.y + captionHeight;
  const meta = { ...flow.generatorMeta, sourceField: 'geometry' };
  const specs: HybridObjectSpec[] = [];

  if (task.caption) {
    specs.push(
      createTextSpec(flow.nextId('geometry-caption'), {
        text: task.caption,
        left: PAGE_MARGIN.left,
        top: flow.y,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
        kind: 'geometry-caption',
      })
    );
  }

  const path = task.clip
    ? booleanGeometryPath(task.operation, task.subject, task.clip)
    : booleanGeometryPath('unite', task.subject, task.subject);

  specs.push(
    createPathSpec(flow.nextId('geometry-main'), {
      path,
      left,
      top,
      fill: PALETTE.accentSoft,
      stroke: PALETTE.accent,
      strokeWidth: 2.5,
      fillRule: 'evenodd',
      meta,
      kind: 'geometry-part',
    })
  );

  let correctOption = 0;
  if (task.options?.length) {
    const optionSize = size * 0.5;
    const gap = 16;
    const count = Math.min(task.options.length, OPTION_LABELS.length);
    const totalWidth = count * optionSize + (count - 1) * gap;
    const startX = PAGE_MARGIN.left + Math.max(0, (CONTENT_WIDTH - totalWidth) / 2);
    const optionTop = top + size + 20;

    task.options.slice(0, count).forEach((option, index) => {
      const optionPath = booleanGeometryPath('unite', option, option);
      specs.push(
        createPathSpec(flow.nextId('geometry-option'), {
          path: optionPath,
          left: startX + index * (optionSize + gap),
          top: optionTop,
          fill: PALETTE.paper,
          stroke: PALETTE.ink,
          strokeWidth: 2,
          meta: { ...meta, itemIndex: index },
          kind: 'geometry-option',
        })
      );
      specs.push(
        createTextSpec(flow.nextId('geometry-option-label'), {
          text: OPTION_LABELS[index],
          left: startX + index * (optionSize + gap),
          top: optionTop + optionSize + 4,
          width: optionSize,
          fontSize: 11,
          bold: true,
          align: 'center',
          fill: PALETTE.body,
          meta,
          kind: 'geometry-option-label',
        })
      );
    });
    correctOption = 0;
  }

  flow.addObjects(specs, totalHeight);
  flow.spacer(8);
  return { height: totalHeight, correctOption };
};

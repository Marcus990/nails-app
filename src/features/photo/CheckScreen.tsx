import { AnalysisView } from './AnalysisView';
import { currentVersions } from './photoDraft';
import { usePhotoDraft } from './PhotoDraftProvider';
import { PhotoNeeded } from './PhotoNeeded';
import { ResultView } from './ResultView';

const TITLE = 'Check the draft';

export function CheckScreen() {
  const { draft, dispatch } = usePhotoDraft();
  if (!draft) return <PhotoNeeded title={TITLE} />;

  const analysis = currentVersions(draft).at(-1);
  if (!analysis) return <AnalysisView title={TITLE} draft={draft} dispatch={dispatch} />;
  return <ResultView title={TITLE} draft={draft} analysis={analysis} dispatch={dispatch} />;
}

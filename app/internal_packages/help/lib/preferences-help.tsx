import React from 'react';
import { localized } from 'mailspring-exports';
import { getCurrentLocale } from '../../../src/intl';
import { helpTopics, topicMatches, HelpBlock, HelpTopic } from './help-content';

const Block = ({ block }: { block: HelpBlock }) => {
  if (typeof block === 'string') return <p>{block}</p>;
  if ('heading' in block) return <h3>{block.heading}</h3>;
  if ('steps' in block) {
    return (
      <ol>
        {block.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    );
  }
  if ('terms' in block) {
    return (
      <dl>
        {block.terms.map(([term, meaning]) => (
          <React.Fragment key={term}>
            <dt>
              <code>{term}</code>
            </dt>
            <dd>{meaning}</dd>
          </React.Fragment>
        ))}
      </dl>
    );
  }
  return (
    <ul>
      {block.points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  );
};

interface PreferencesHelpState {
  query: string;
  topicId: string;
}

export default class PreferencesHelp extends React.Component<
  Record<string, unknown>,
  PreferencesHelpState
> {
  static displayName = 'PreferencesHelp';

  topics: HelpTopic[] = helpTopics(getCurrentLocale(), AppEnv.getConfigDirPath());

  state: PreferencesHelpState = { query: '', topicId: this.topics[0].id };

  render() {
    const { query, topicId } = this.state;
    const shown = this.topics.filter((topic) => topicMatches(topic, query));
    const topic = shown.find((t) => t.id === topicId) || shown[0];

    return (
      <div className="container-help">
        <nav className="help-topics" aria-label={localized('Help')}>
          <input
            type="search"
            className="help-search"
            value={query}
            placeholder={localized('Search help')}
            aria-label={localized('Search help')}
            onChange={(e) => this.setState({ query: e.target.value })}
          />
          {shown.map((t) => (
            <button
              key={t.id}
              className={`help-topic ${topic && t.id === topic.id ? 'selected' : ''}`}
              aria-current={topic && t.id === topic.id ? 'page' : undefined}
              onClick={() => this.setState({ topicId: t.id })}
            >
              {t.title}
            </button>
          ))}
        </nav>
        {topic ? (
          <article className="help-article" key={topic.id}>
            <h2>{topic.title}</h2>
            {topic.blocks.map((block, idx) => (
              <Block key={idx} block={block} />
            ))}
          </article>
        ) : (
          <div className="help-article help-empty">{localized('No help topic matches.')}</div>
        )}
      </div>
    );
  }
}

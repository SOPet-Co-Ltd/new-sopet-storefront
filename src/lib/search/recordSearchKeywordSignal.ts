import { gql } from '@apollo/client';
import { getApolloClient } from '@/lib/graphql/client';
import { ensureSessionId } from '@/lib/session';

const RecordSearchKeywordSignalDocument = gql`
  mutation RecordSearchKeywordSignal($input: RecordSearchKeywordSignalInput!) {
    recordSearchKeywordSignal(input: $input) {
      recorded
      promoted
    }
  }
`;

export type SearchKeywordSignalSource = 'product_view' | 'add_to_cart' | 'zero_result_followup';

const inflightKeys = new Set<string>();

export async function recordSearchKeywordSignal(input: {
  productId: string;
  query: string;
  source: SearchKeywordSignalSource;
}): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  const query = input.query.trim();
  if (!query) {
    return;
  }

  const sessionId = ensureSessionId();
  const dedupeKey = `${input.productId}:${query}:${input.source}:${sessionId}`;
  if (inflightKeys.has(dedupeKey)) {
    return;
  }

  inflightKeys.add(dedupeKey);

  try {
    const client = getApolloClient();
    await client.mutate({
      mutation: RecordSearchKeywordSignalDocument,
      variables: {
        input: {
          productId: input.productId,
          query,
          sessionId,
          source: input.source,
        },
      },
    });
  } catch {
    // Best-effort learning signal; search must not break for shoppers.
  } finally {
    inflightKeys.delete(dedupeKey);
  }
}

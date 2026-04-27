import axios from 'axios';
import { CommentItem, TagItem } from '../types';

const GRAPH_API_BASE = 'https://graph.facebook.com/v19.0';

async function getRecentPosts(
  accountId: string,
  accessToken: string
): Promise<Array<{ id: string; caption: string; permalink: string }>> {
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const response = await axios.get(`${GRAPH_API_BASE}/${accountId}/media`, {
    params: {
      fields: 'id,caption,permalink,timestamp',
      since: thirtyDaysAgo,
      access_token: accessToken,
      limit: 50,
    },
  });

  return response.data.data || [];
}

export async function getPostComments(
  accountId: string,
  accessToken: string
): Promise<CommentItem[]> {
  const posts = await getRecentPosts(accountId, accessToken);
  const allComments: CommentItem[] = [];

  for (const post of posts) {
    const response = await axios.get(
      `${GRAPH_API_BASE}/${post.id}/comments`,
      {
        params: {
          fields: 'id,text,username,timestamp',
          access_token: accessToken,
          limit: 100,
        },
      }
    );

    const comments = response.data.data || [];
    for (const comment of comments) {
      allComments.push({
        id: comment.id,
        text: comment.text,
        username: comment.username,
        postId: post.id,
        postCaption: post.caption || '',
        permalink: post.permalink,
        timestamp: comment.timestamp,
        source: 'post_comment',
      });
    }
  }

  return allComments;
}

export async function getMentionedComments(
  accountId: string,
  accessToken: string
): Promise<CommentItem[]> {
  const response = await axios.get(
    `${GRAPH_API_BASE}/${accountId}/mentioned_comments`,
    {
      params: {
        fields: 'id,text,username,timestamp,media{id,caption,permalink}',
        access_token: accessToken,
        limit: 100,
      },
    }
  );

  const data = response.data.data || [];
  return data.map((item: any): CommentItem => ({
    id: item.id,
    text: item.text,
    username: item.username,
    postId: item.media?.id || '',
    postCaption: item.media?.caption || '',
    permalink: item.media?.permalink || '',
    timestamp: item.timestamp,
    source: 'mentioned_comment',
  }));
}

export async function getCrossPageTags(
  accountId: string,
  accessToken: string
): Promise<TagItem[]> {
  const response = await axios.get(`${GRAPH_API_BASE}/${accountId}/tags`, {
    params: {
      fields: 'id,caption,username,permalink,timestamp',
      access_token: accessToken,
      limit: 100,
    },
  });

  const data = response.data.data || [];
  return data.map((item: any): TagItem => ({
    id: item.id,
    caption: item.caption || '',
    username: item.username,
    permalink: item.permalink,
    timestamp: item.timestamp,
    source: 'cross_page_tag',
  }));
}

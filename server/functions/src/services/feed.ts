import {Firestore} from "firebase-admin/firestore";

/**
 * Squad feed upkeep. Posts and comments are end-to-end encrypted, so the
 * server never reads them; it only keeps counts and cleans up.
 *   groups/{groupId}/posts/{postId}  { authorId, ciphertext, keyVersion,
 *                                       createdAt, reactionCount,
 *                                       commentCount }
 */

export type FeedCounter = "reactions" | "comments";

const COUNT_FIELD: Record<FeedCounter, string> = {
  reactions: "reactionCount",
  comments: "commentCount",
};

/**
 * Recounts a post's reactions or comments. Counting (instead of +1/-1) keeps
 * the number right even when a trigger is delivered twice.
 * @param {Firestore} db Firestore.
 * @param {string} groupId Group.
 * @param {string} postId Post.
 * @param {FeedCounter} counter Which subcollection to count.
 * @return {Promise<number | null>} New count, or null if the post is gone.
 */
export async function recountPost(
  db: Firestore,
  groupId: string,
  postId: string,
  counter: FeedCounter,
): Promise<number | null> {
  const postRef = db.collection("groups").doc(groupId)
    .collection("posts").doc(postId);
  return db.runTransaction(async (tx) => {
    const post = await tx.get(postRef);
    if (!post.exists) return null;
    const count = (await tx.get(postRef.collection(counter).count()))
      .data().count;
    if (post.get(COUNT_FIELD[counter]) !== count) {
      tx.update(postRef, {[COUNT_FIELD[counter]]: count});
    }
    return count;
  });
}

/**
 * Deletes a removed post's reactions and comments.
 * @param {Firestore} db Firestore.
 * @param {string} groupId Group.
 * @param {string} postId Post.
 * @return {Promise<void>} Resolves when done.
 */
export async function deletePostChildren(
  db: Firestore,
  groupId: string,
  postId: string,
): Promise<void> {
  const postRef = db.collection("groups").doc(groupId)
    .collection("posts").doc(postId);
  await Promise.all([
    db.recursiveDelete(postRef.collection("reactions")),
    db.recursiveDelete(postRef.collection("comments")),
  ]);
}

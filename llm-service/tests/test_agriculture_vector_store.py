"""Integration checks for persistent ingestion and text retrieval."""

from __future__ import annotations

import unittest

from app.services.vector_store import (
    AgricultureVectorStore,
    COLLECTION_NAME,
    DEFAULT_DB_DIR,
    ingest_embeddings,
)


class AgricultureVectorStoreIntegrationTests(unittest.TestCase):
    def test_ingestion_is_idempotent_and_search_returns_expected_records(self):
        first = ingest_embeddings(batch_size=200)
        second = ingest_embeddings(batch_size=200)
        self.assertEqual(first["collection"], COLLECTION_NAME)
        self.assertEqual(first["ingested"], 1914)
        self.assertEqual(first["collection_count"], 1914)
        self.assertEqual(first["distance_space"], "cosine")
        self.assertEqual(first["batches"], 10)
        self.assertEqual(second["collection_count"], 1914)
        self.assertEqual(second["stale_ids_removed"], 0)

        store = AgricultureVectorStore()
        persisted = store.collection.get(
            ids=["agriculture-000000", "agriculture-001913"],
            include=["documents", "metadatas"],
        )
        self.assertEqual(persisted["ids"], ["agriculture-000000", "agriculture-001913"])
        self.assertEqual(persisted["metadatas"][0]["question"], "why is crop rotation important in farming?")
        self.assertTrue(persisted["metadatas"][0]["answer"].startswith("This helps to prevent soil erosion"))

        expected_queries = {
            "Why is crop rotation beneficial for soil and pests?": "agriculture-000000",
            "What are the different methods of irrigation?": "agriculture-000002",
        }
        for query, expected_id in expected_queries.items():
            with self.subTest(query=query):
                results = store.search(query, top_k=3)
                self.assertEqual(len(results), 3)
                self.assertEqual(results[0]["id"], expected_id)
                self.assertTrue(all("answer" in result and isinstance(result["score"], float) for result in results))


if __name__ == "__main__":
    unittest.main()

import sys, os, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "scripts"))
from hypothesis import given, strategies as st, settings
from stylesnap_private_json import encode_private_json, decode_private_json


class PrivateJsonRoundTrip(unittest.TestCase):
    @settings(max_examples=50)
    @given(st.binary(min_size=1, max_size=2048))
    def test_encode_decode_roundtrip_manifests(self, raw):
        compressed, descriptor = encode_private_json("manifests", raw)
        out, _ = decode_private_json("manifests", compressed, descriptor["raw_sha256"], descriptor)
        self.assertEqual(out, raw)
        self.assertEqual(descriptor["raw_bytes"], len(raw))

    @settings(max_examples=50)
    @given(st.binary(min_size=1, max_size=2048))
    def test_encode_is_deterministic(self, raw):
        a, _ = encode_private_json("checkpoints", raw)
        b, _ = encode_private_json("checkpoints", raw)
        self.assertEqual(a, b)

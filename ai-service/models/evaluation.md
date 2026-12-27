# Model Evaluation — Smart Campus AI Service

Dataset: 630 labeled complaints (240 real records from the production seed
data + template-generated synthetic examples balancing every category to 70+).
Preprocessing: lowercase, hyphen joining, letters only. Features: TF-IDF
(unigrams + bigrams, English stopwords removed, min_df=2).

## Category model (Multinomial Naive Bayes)

Test set: 126 complaints (20% stratified hold-out, never seen in training).

### Model comparison (macro-averaged)

| Model | Accuracy | Precision | Recall | F1 |
|---|---|---|---|---|
| Multinomial Naive Bayes **(selected)** | 0.9921 | 0.9926 | 0.9921 | 0.9921 |
| Logistic Regression | 0.9921 | 0.9926 | 0.9921 | 0.9921 |
| Linear SVM | 0.9921 | 0.9926 | 0.9921 | 0.9921 |

### Selected model: accuracy 0.992, precision 0.993, recall 0.992, F1 0.992

### Per-class report

```
              precision    recall  f1-score   support

    cleaning       1.00      1.00      1.00        14
  electrical       1.00      1.00      1.00        14
   furniture       1.00      1.00      1.00        14
          it       1.00      0.93      0.96        14
         lab       0.93      1.00      0.97        14
 maintenance       1.00      1.00      1.00        14
       other       1.00      1.00      1.00        14
    plumbing       1.00      1.00      1.00        14
    security       1.00      1.00      1.00        14

    accuracy                           0.99       126
   macro avg       0.99      0.99      0.99       126
weighted avg       0.99      0.99      0.99       126
```

### Confusion matrix

| actual \ predicted | cleaning | electrical | furniture | it | lab | maintenance | other | plumbing | security |
|---|---|---|---|---|---|---|---|---|---|
| **cleaning** | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **electrical** | 0 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **furniture** | 0 | 0 | 14 | 0 | 0 | 0 | 0 | 0 | 0 |
| **it** | 0 | 0 | 0 | 13 | 1 | 0 | 0 | 0 | 0 |
| **lab** | 0 | 0 | 0 | 0 | 14 | 0 | 0 | 0 | 0 |
| **maintenance** | 0 | 0 | 0 | 0 | 0 | 14 | 0 | 0 | 0 |
| **other** | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 0 | 0 |
| **plumbing** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 0 |
| **security** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 14 |


## Priority model (Multinomial Naive Bayes)

Test set: 126 complaints (20% stratified hold-out, never seen in training).

### Model comparison (macro-averaged)

| Model | Accuracy | Precision | Recall | F1 |
|---|---|---|---|---|
| Multinomial Naive Bayes **(selected)** | 0.8889 | 0.9106 | 0.8772 | 0.8903 |
| Logistic Regression | 0.8889 | 0.9106 | 0.8772 | 0.8903 |
| Linear SVM | 0.881 | 0.9058 | 0.8707 | 0.884 |

### Selected model: accuracy 0.889, precision 0.911, recall 0.877, F1 0.890

### Per-class report

```
              precision    recall  f1-score   support

    critical       0.93      0.82      0.88        17
        high       0.89      0.82      0.85        38
         low       1.00      0.89      0.94        28
      medium       0.82      0.98      0.89        43

    accuracy                           0.89       126
   macro avg       0.91      0.88      0.89       126
weighted avg       0.90      0.89      0.89       126
```

### Confusion matrix

| actual \ predicted | critical | high | low | medium |
|---|---|---|---|---|
| **critical** | 14 | 3 | 0 | 0 |
| **high** | 1 | 31 | 0 | 6 |
| **low** | 0 | 0 | 25 | 3 |
| **medium** | 0 | 1 | 0 | 42 |


## Known limitations

- Synthetic rows generated from the same template share wording, so test
  scores are optimistic compared to fully unseen real-world complaints.
- Stopword removal discards negation ("not working"), which can misdirect
  the category model on some phrasings.
- Priority is subjective; the ~89% ceiling reflects label ambiguity, not
  model failure. A rule-based safety override (danger-word list) forces
  `critical` at prediction time, and safety impact guarantees at least `high`.
- Low-confidence predictions are intended for admin review (the `ai_reviewed`
  workflow in the Laravel application).
